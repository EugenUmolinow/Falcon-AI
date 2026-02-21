import { Router } from 'express';
import { db } from '../db';
import { savedFilters } from '@shared/schema';
import { eq, and } from 'drizzle-orm';

const router = Router();

router.get('/', async (req, res) => {
  try {
    if (!req.session?.userId || !req.session?.organizationId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const filters = await db.query.savedFilters.findMany({
      where: and(
        eq(savedFilters.userId, req.session.userId),
        eq(savedFilters.organizationId, req.session.organizationId)
      ),
      orderBy: (savedFilters, { desc }) => [desc(savedFilters.createdAt)]
    });

    res.json(filters);
  } catch (error) {
    console.error('[Saved Filters] Error fetching filters:', error);
    res.status(500).json({ error: 'Failed to fetch saved filters' });
  }
});

router.post('/', async (req, res) => {
  try {
    if (!req.session?.userId || !req.session?.organizationId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { name, filterData, isDefault } = req.body;

    if (!name || !filterData) {
      return res.status(400).json({ error: 'Name and filterData are required' });
    }

    if (isDefault) {
      await db.update(savedFilters)
        .set({ isDefault: false })
        .where(and(
          eq(savedFilters.userId, req.session.userId),
          eq(savedFilters.organizationId, req.session.organizationId)
        ));
    }

    const [newFilter] = await db.insert(savedFilters).values({
      userId: req.session.userId,
      organizationId: req.session.organizationId,
      name,
      filterData,
      isDefault: isDefault || false
    }).returning();

    res.json(newFilter);
  } catch (error) {
    console.error('[Saved Filters] Error creating filter:', error);
    res.status(500).json({ error: 'Failed to save filter' });
  }
});

router.patch('/:id', async (req, res) => {
  try {
    if (!req.session?.userId || !req.session?.organizationId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const filterId = parseInt(req.params.id);
    const { name, filterData, isDefault } = req.body;

    const existing = await db.query.savedFilters.findFirst({
      where: and(
        eq(savedFilters.id, filterId),
        eq(savedFilters.userId, req.session.userId),
        eq(savedFilters.organizationId, req.session.organizationId)
      )
    });

    if (!existing) {
      return res.status(404).json({ error: 'Filter not found' });
    }

    if (isDefault) {
      await db.update(savedFilters)
        .set({ isDefault: false })
        .where(and(
          eq(savedFilters.userId, req.session.userId),
          eq(savedFilters.organizationId, req.session.organizationId)
        ));
    }

    const [updated] = await db.update(savedFilters)
      .set({
        ...(name && { name }),
        ...(filterData && { filterData }),
        ...(isDefault !== undefined && { isDefault }),
        updatedAt: new Date()
      })
      .where(eq(savedFilters.id, filterId))
      .returning();

    res.json(updated);
  } catch (error) {
    console.error('[Saved Filters] Error updating filter:', error);
    res.status(500).json({ error: 'Failed to update filter' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    if (!req.session?.userId || !req.session?.organizationId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const filterId = parseInt(req.params.id);

    const existing = await db.query.savedFilters.findFirst({
      where: and(
        eq(savedFilters.id, filterId),
        eq(savedFilters.userId, req.session.userId),
        eq(savedFilters.organizationId, req.session.organizationId)
      )
    });

    if (!existing) {
      return res.status(404).json({ error: 'Filter not found' });
    }

    await db.delete(savedFilters).where(eq(savedFilters.id, filterId));

    res.json({ success: true });
  } catch (error) {
    console.error('[Saved Filters] Error deleting filter:', error);
    res.status(500).json({ error: 'Failed to delete filter' });
  }
});

export default router;
