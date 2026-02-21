import { Router } from 'express';
import { storage } from '../storage';
import { insertOwnerSchema, type Owner, owners, vehicles } from '@shared/schema';
import { authMiddleware } from '../middleware/auth';
import { db } from '../db';
import { eq, sql, desc, and, isNull } from 'drizzle-orm';

const router = Router();

router.get('/', authMiddleware, async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    
    // Get owners with vehicle count
    const orgCondition = organizationId === null 
      ? isNull(owners.organizationId)
      : eq(owners.organizationId, organizationId);
    
    const result = await db
      .select({
        id: owners.id,
        organizationId: owners.organizationId,
        crm2ExternalId: owners.crm2ExternalId,
        companyName: owners.companyName,
        firstName: owners.firstName,
        lastName: owners.lastName,
        address: owners.address,
        city: owners.city,
        state: owners.state,
        zip: owners.zip,
        email: owners.email,
        phones: owners.phones,
        taxpayerId: owners.taxpayerId,
        source: owners.source,
        createdAt: owners.createdAt,
        updatedAt: owners.updatedAt,
        vehicleCount: sql<number>`count(${vehicles.id})::int`.as('vehicleCount'),
      })
      .from(owners)
      .leftJoin(vehicles, eq(vehicles.ownerId, owners.id))
      .where(orgCondition)
      .groupBy(owners.id)
      .orderBy(desc(owners.createdAt));
    
    res.json({ owners: result });
  } catch (error: any) {
    console.error('[Owners API] Error getting owners:', error);
    res.status(500).json({ error: error.message });
  }
});

router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const organizationId = req.user?.organizationId ?? null;
    const owner = await storage.getOwner(id, organizationId);
    
    if (!owner) {
      return res.status(404).json({ error: 'Owner not found' });
    }
    
    res.json(owner);
  } catch (error: any) {
    console.error('[Owners API] Error getting owner:', error);
    res.status(500).json({ error: error.message });
  }
});

router.post('/', authMiddleware, async (req, res) => {
  try {
    const organizationId = req.user?.organizationId ?? null;
    
    const ownerData = {
      ...req.body,
      organizationId,
      phones: req.body.phones ? JSON.stringify(req.body.phones) : null,
    };
    
    const owner = await storage.createOwner(ownerData);
    res.status(201).json(owner);
  } catch (error: any) {
    console.error('[Owners API] Error creating owner:', error);
    res.status(500).json({ error: error.message });
  }
});

router.patch('/:id', authMiddleware, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const organizationId = req.user?.organizationId ?? null;
    
    const existingOwner = await storage.getOwner(id, organizationId);
    if (!existingOwner) {
      return res.status(404).json({ error: 'Owner not found' });
    }
    
    const updateData = {
      ...req.body,
      phones: req.body.phones ? JSON.stringify(req.body.phones) : undefined,
    };
    
    const owner = await storage.updateOwner(id, updateData);
    res.json(owner);
  } catch (error: any) {
    console.error('[Owners API] Error updating owner:', error);
    res.status(500).json({ error: error.message });
  }
});

router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const organizationId = req.user?.organizationId ?? null;
    
    const existingOwner = await storage.getOwner(id, organizationId);
    if (!existingOwner) {
      return res.status(404).json({ error: 'Owner not found' });
    }
    
    const deleted = await storage.deleteOwner(id);
    if (deleted) {
      res.json({ success: true });
    } else {
      res.status(500).json({ error: 'Failed to delete owner' });
    }
  } catch (error: any) {
    console.error('[Owners API] Error deleting owner:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
