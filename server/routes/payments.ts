import { Router, Request, Response } from 'express';
import { db } from '../db';
import { accountingRecords, orders, offers, users, drivers, vehicles, units, brokers, organizations, bids, InsertAccountingRecord } from '@shared/schema';
import { eq, and, desc, sql, inArray } from 'drizzle-orm';
import { authMiddleware } from '../middleware/auth';
import { financeBackendService } from '../services/finance-backend';

const router = Router();

// Apply auth middleware to all routes in this router
router.use(authMiddleware);

function getMonday(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

router.get('/accounting-records', async (req: Request, res: Response) => {
  try {
    const user = req.user as any;
    if (!user?.organizationId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const result = await db
      .select()
      .from(accountingRecords)
      .where(eq(accountingRecords.organizationId, user.organizationId))
      .orderBy(desc(accountingRecords.createdAt));

    res.json(result);
  } catch (error) {
    console.error('[Accounting] Error fetching records:', error);
    res.status(500).json({ error: 'Failed to fetch accounting records' });
  }
});

router.get('/accounting-records/:id', async (req: Request, res: Response) => {
  try {
    const user = req.user as any;
    if (!user?.organizationId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const recordId = parseInt(req.params.id);
    const [record] = await db
      .select()
      .from(accountingRecords)
      .where(and(
        eq(accountingRecords.id, recordId),
        eq(accountingRecords.organizationId, user.organizationId)
      ));

    if (!record) {
      return res.status(404).json({ error: 'Record not found' });
    }

    res.json(record);
  } catch (error) {
    console.error('[Accounting] Error fetching record:', error);
    res.status(500).json({ error: 'Failed to fetch accounting record' });
  }
});

router.post('/accounting-records/from-order/:orderId', async (req: Request, res: Response) => {
  try {
    console.log('[Accounting] POST /accounting-records/from-order/:orderId called');
    console.log('[Accounting] req.user:', req.user);
    console.log('[Accounting] req.isAuthenticated:', req.isAuthenticated?.());
    console.log('[Accounting] Session ID:', req.sessionID);
    
    const user = req.user as any;
    if (!user?.organizationId) {
      console.log('[Accounting] 401 - No user or organizationId');
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const orderId = parseInt(req.params.orderId);

    const [order] = await db
      .select()
      .from(orders)
      .where(and(
        eq(orders.id, orderId),
        eq(orders.organizationId, user.organizationId)
      ));

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    if (order.status !== 'completed') {
      return res.status(400).json({ error: 'Order must be completed to send to accounting' });
    }

    const existingRecord = await db
      .select()
      .from(accountingRecords)
      .where(eq(accountingRecords.orderId, orderId))
      .limit(1);

    if (existingRecord.length > 0) {
      return res.status(400).json({ error: 'Accounting record already exists for this order' });
    }

    const [offer] = await db
      .select()
      .from(offers)
      .where(eq(offers.orderId, orderId));

    let brokerName = '';
    if (offer?.brokerId) {
      const [broker] = await db
        .select()
        .from(brokers)
        .where(eq(brokers.id, offer.brokerId));
      brokerName = broker?.companyName || '';
    }

    // Get driver_price from the bid that created this order
    let driverCost: number | null = null;
    if (offer?.id) {
      const [bid] = await db
        .select()
        .from(bids)
        .where(and(
          eq(bids.offerId, offer.id),
          eq(bids.orderId, orderId)
        ));
      if (bid?.driverPrice) {
        driverCost = Number(bid.driverPrice);
      }
    }

    let driverFullName = '';
    let unitNum = '';
    if (order.assignedVehicleId) {
      const [vehicle] = await db
        .select()
        .from(vehicles)
        .where(eq(vehicles.id, order.assignedVehicleId));
      
      if (vehicle) {
        unitNum = vehicle.number || '';
        
        if (order.assignedDriverId) {
          const [driver] = await db
            .select()
            .from(drivers)
            .where(eq(drivers.id, order.assignedDriverId));
          driverFullName = driver ? `${driver.firstName} ${driver.lastName}` : '';
        }
      }
    }

    const deliveryDate = order.actualDeliveryDate || order.deliveryDate || new Date();
    const weekStart = getMonday(new Date(deliveryDate));

    const recordData: InsertAccountingRecord = {
      orderId: order.id,
      organizationId: user.organizationId,
      status: 0,
      regDate: new Date().toISOString().split('T')[0],
      week: weekStart.toISOString().split('T')[0],
      loadCount: 1,
      dispatcherId: user.id,
      unitNumber: unitNum,
      driverName: driverFullName,
      brokerageName: brokerName,
      fromAddress: offer?.pickupCity ? `${offer.pickupCity}, ${offer.pickupState}` : order.pickupAddress || '',
      fromState: offer?.pickupState || '',
      fromDate: order.pickupDate ? new Date(order.pickupDate) : null,
      toAddress: offer?.deliveryCity ? `${offer.deliveryCity}, ${offer.deliveryState}` : order.deliveryAddress || '',
      toState: offer?.deliveryState || '',
      toDate: order.actualDeliveryDate ? new Date(order.actualDeliveryDate) : (order.deliveryDate ? new Date(order.deliveryDate) : null),
      miles: order.distanceMiles || null,
      gross: offer?.price || order.totalPrice || null,
      driverCost: driverCost,
    };

    const [newRecord] = await db
      .insert(accountingRecords)
      .values(recordData)
      .returning();

    console.log(`[Accounting] Created record ${newRecord.id} from order ${orderId}`);
    res.status(201).json(newRecord);
  } catch (error) {
    console.error('[Accounting] Error creating record from order:', error);
    res.status(500).json({ error: 'Failed to create accounting record' });
  }
});

router.patch('/accounting-records/:id', async (req: Request, res: Response) => {
  try {
    const user = req.user as any;
    if (!user?.organizationId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const recordId = parseInt(req.params.id);
    
    const [existing] = await db
      .select()
      .from(accountingRecords)
      .where(and(
        eq(accountingRecords.id, recordId),
        eq(accountingRecords.organizationId, user.organizationId)
      ));

    if (!existing) {
      return res.status(404).json({ error: 'Record not found' });
    }

    const allowedFields = [
      'status', 'sylNumber', 'rNumber', 'netSuite', 'loadCount', 'comment',
      'dispatcherPercentage', 'isFactoring', 'quickPay', 'directPayment',
      'ownerOperatorBusinessName', 'driverCost', 'driverIsPayed'
    ];

    const updateData: Record<string, any> = { updatedAt: new Date() };
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updateData[field] = req.body[field];
      }
    }

    const [updated] = await db
      .update(accountingRecords)
      .set(updateData)
      .where(eq(accountingRecords.id, recordId))
      .returning();

    console.log(`[Accounting] Updated record ${recordId}`);
    res.json(updated);
  } catch (error) {
    console.error('[Accounting] Error updating record:', error);
    res.status(500).json({ error: 'Failed to update accounting record' });
  }
});

router.delete('/accounting-records/:id', async (req: Request, res: Response) => {
  try {
    const user = req.user as any;
    if (!user?.organizationId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const recordId = parseInt(req.params.id);
    
    const [existing] = await db
      .select()
      .from(accountingRecords)
      .where(and(
        eq(accountingRecords.id, recordId),
        eq(accountingRecords.organizationId, user.organizationId)
      ));

    if (!existing) {
      return res.status(404).json({ error: 'Record not found' });
    }

    await db.delete(accountingRecords).where(eq(accountingRecords.id, recordId));

    console.log(`[Accounting] Deleted record ${recordId}`);
    res.json({ success: true });
  } catch (error) {
    console.error('[Accounting] Error deleting record:', error);
    res.status(500).json({ error: 'Failed to delete accounting record' });
  }
});

router.post('/accounting-records/:id/sync', async (req: Request, res: Response) => {
  try {
    const user = req.user as any;
    if (!user?.organizationId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const recordId = parseInt(req.params.id);
    
    const [existing] = await db
      .select()
      .from(accountingRecords)
      .where(and(
        eq(accountingRecords.id, recordId),
        eq(accountingRecords.organizationId, user.organizationId)
      ));

    if (!existing) {
      return res.status(404).json({ error: 'Record not found' });
    }

    const result = await financeBackendService.syncRecord(recordId);

    if (result.success) {
      console.log(`[Accounting] Synced record ${recordId} to external system, externalId: ${result.externalId}`);
      res.json({ success: true, externalId: result.externalId });
    } else {
      console.error(`[Accounting] Sync failed for record ${recordId}: ${result.error}`);
      res.status(400).json({ error: result.error });
    }
  } catch (error) {
    console.error('[Accounting] Error syncing record:', error);
    res.status(500).json({ error: 'Failed to sync accounting record' });
  }
});

router.post('/accounting-records/sync-batch', async (req: Request, res: Response) => {
  try {
    const user = req.user as any;
    if (!user?.organizationId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { recordIds } = req.body;
    if (!Array.isArray(recordIds) || recordIds.length === 0) {
      return res.status(400).json({ error: 'recordIds array required' });
    }

    const records = await db
      .select()
      .from(accountingRecords)
      .where(and(
        inArray(accountingRecords.id, recordIds),
        eq(accountingRecords.organizationId, user.organizationId)
      ));

    const validIds = records.map(r => r.id);
    const result = await financeBackendService.syncMultipleRecords(validIds);

    console.log(`[Accounting] Batch sync: ${result.synced} synced, ${result.failed} failed`);
    res.json(result);
  } catch (error) {
    console.error('[Accounting] Error batch syncing records:', error);
    res.status(500).json({ error: 'Failed to batch sync accounting records' });
  }
});

export default router;
