import { db } from "../server/db";
import { sql } from "drizzle-orm";

const DAYS_TO_KEEP = 10;
const BATCH_SIZE = 1000;

function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function cleanupOldData() {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - DAYS_TO_KEEP);

  console.log(`[Cleanup] Starting database cleanup...`);
  console.log(`[Cleanup] Cutoff date: ${cutoffDate.toISOString()}`);
  console.log(`[Cleanup] Batch size: ${BATCH_SIZE}`);
  console.log(`---`);

  try {
    console.log(`[Cleanup] Step 1: Cleaning broker_messages...`);
    let totalDeletedMessages = 0;
    while (true) {
      const result = await db.execute(sql`
        WITH to_delete AS (
          SELECT id FROM broker_messages 
          WHERE created_at < ${cutoffDate} 
          LIMIT ${BATCH_SIZE}
        ),
        delete_reads AS (
          DELETE FROM notification_reads 
          WHERE broker_message_id IN (SELECT id FROM to_delete)
        ),
        delete_notifs AS (
          DELETE FROM notifications 
          WHERE broker_message_id IN (SELECT id FROM to_delete)
        )
        DELETE FROM broker_messages 
        WHERE id IN (SELECT id FROM to_delete)
        RETURNING id
      `);
      
      const deletedCount = result.rowCount || 0;
      if (deletedCount === 0) break;
      
      totalDeletedMessages += deletedCount;
      console.log(`[Cleanup] Messages: +${deletedCount} (total: ${totalDeletedMessages})`);
      await sleep(100);
    }
    console.log(`[Cleanup] Broker messages done: ${totalDeletedMessages}`);

    console.log(`---`);
    console.log(`[Cleanup] Step 2: Cleaning offers...`);
    let totalDeletedOffers = 0;
    while (true) {
      const result = await db.execute(sql`
        WITH to_delete AS (
          SELECT id FROM offers 
          WHERE created_at < ${cutoffDate} 
          LIMIT ${BATCH_SIZE}
        ),
        delete_user_reads AS (
          DELETE FROM user_offer_reads 
          WHERE offer_id IN (SELECT id FROM to_delete)
        ),
        delete_notifs_offers AS (
          DELETE FROM notifications 
          WHERE offer_id IN (SELECT id FROM to_delete)
        ),
        delete_notifs_bids AS (
          DELETE FROM notifications 
          WHERE bid_id IN (SELECT id FROM bids WHERE offer_id IN (SELECT id FROM to_delete))
        ),
        delete_broker_msgs AS (
          DELETE FROM broker_messages 
          WHERE bid_id IN (SELECT id FROM bids WHERE offer_id IN (SELECT id FROM to_delete))
        ),
        delete_bids AS (
          DELETE FROM bids 
          WHERE offer_id IN (SELECT id FROM to_delete)
        )
        DELETE FROM offers 
        WHERE id IN (SELECT id FROM to_delete)
        RETURNING id
      `);
      
      const deletedCount = result.rowCount || 0;
      if (deletedCount === 0) break;
      
      totalDeletedOffers += deletedCount;
      console.log(`[Cleanup] Offers: +${deletedCount} (total: ${totalDeletedOffers})`);
      await sleep(100);
    }
    console.log(`[Cleanup] Offers done: ${totalDeletedOffers}`);

    console.log(`---`);
    console.log(`[Cleanup] Step 3: VACUUM...`);
    await db.execute(sql`VACUUM ANALYZE broker_messages`);
    await db.execute(sql`VACUUM ANALYZE offers`);
    await db.execute(sql`VACUUM ANALYZE bids`);
    console.log(`[Cleanup] VACUUM done.`);

    console.log(`---`);
    const sizeResult = await db.execute(sql`
      SELECT relname, pg_size_pretty(pg_total_relation_size(relid)) AS size, n_live_tup AS rows
      FROM pg_stat_user_tables 
      WHERE relname IN ('broker_messages', 'offers', 'bids')
      ORDER BY pg_total_relation_size(relid) DESC
    `);
    console.log(`[Cleanup] Final sizes:`);
    for (const row of sizeResult.rows as any[]) {
      console.log(`  ${row.relname}: ${row.size} (${row.rows} rows)`);
    }
    console.log(`[Cleanup] Done!`);

  } catch (error) {
    console.error(`[Cleanup] Error:`, error);
    process.exit(1);
  }
}

cleanupOldData()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
