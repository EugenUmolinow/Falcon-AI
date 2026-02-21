import { db } from "../server/db";
import { brokerMessages, notificationReads, notifications } from "../shared/schema";
import { lt, sql } from "drizzle-orm";

const DAYS_TO_KEEP = 10;

async function cleanupOldBrokerMessages() {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - DAYS_TO_KEEP);

  console.log(`[Cleanup] Starting broker_messages cleanup...`);
  console.log(`[Cleanup] Cutoff date: ${cutoffDate.toISOString()} (messages older than ${DAYS_TO_KEEP} days)`);

  try {
    const countResult = await db
      .select({ count: sql<number>`count(*)` })
      .from(brokerMessages)
      .where(lt(brokerMessages.createdAt, cutoffDate));

    const totalToDelete = Number(countResult[0]?.count || 0);

    if (totalToDelete === 0) {
      console.log(`[Cleanup] No broker messages older than ${DAYS_TO_KEEP} days found.`);
      return;
    }

    console.log(`[Cleanup] Found ${totalToDelete} broker messages to delete.`);

    const readsResult = await db.execute(sql`
      DELETE FROM notification_reads 
      WHERE broker_message_id IN (
        SELECT id FROM broker_messages WHERE created_at < ${cutoffDate}
      )
    `);
    console.log(`[Cleanup] Deleted notification_reads entries.`);

    const notifResult = await db.execute(sql`
      DELETE FROM notifications 
      WHERE broker_message_id IN (
        SELECT id FROM broker_messages WHERE created_at < ${cutoffDate}
      )
    `);
    console.log(`[Cleanup] Deleted notifications entries.`);

    const messagesResult = await db
      .delete(brokerMessages)
      .where(lt(brokerMessages.createdAt, cutoffDate));

    console.log(`[Cleanup] Deleted ${totalToDelete} broker_messages entries.`);
    console.log(`[Cleanup] Cleanup completed successfully.`);

  } catch (error) {
    console.error(`[Cleanup] Error during cleanup:`, error);
    process.exit(1);
  }
}

cleanupOldBrokerMessages()
  .then(() => {
    console.log(`[Cleanup] Done.`);
    process.exit(0);
  })
  .catch((err) => {
    console.error(`[Cleanup] Fatal error:`, err);
    process.exit(1);
  });
