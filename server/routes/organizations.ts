import { Router } from 'express';
import { db } from '../db';
import { organizations } from '../../shared/schema';
import { eq } from 'drizzle-orm';
import { randomBytes } from 'crypto';

const router = Router();

function generateApiToken(): string {
  return randomBytes(32).toString('base64url');
}

// Get all organizations
router.get('/', async (req: any, res) => {
  try {
    const orgs = await db.select().from(organizations).orderBy(organizations.id);
    
    res.json({
      success: true,
      organizations: orgs
    });
  } catch (error) {
    console.error('[Organizations API] Error fetching organizations:', error);
    res.status(500).json({
      error: 'Failed to fetch organizations',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get current user's organization (for MC# and other org info)
router.get('/current', async (req: any, res) => {
  try {
    const organizationId = req.user?.organizationId;
    
    console.log('[Organizations API] /current request - organizationId:', organizationId);
    
    if (!organizationId) {
      console.log('[Organizations API] No organization context in session');
      return res.status(401).json({
        error: 'No organization context'
      });
    }
    
    const org = await db.select()
      .from(organizations)
      .where(eq(organizations.id, organizationId))
      .limit(1);
    
    if (org.length === 0) {
      return res.status(404).json({
        error: 'Organization not found'
      });
    }
    
    console.log('[Organizations API] Returning org:', org[0].name, 'MC#:', org[0].mcNumber);
    
    res.json({
      success: true,
      organization: {
        id: org[0].id,
        name: org[0].name,
        mcNumber: org[0].mcNumber || null,
        emailAddress: org[0].emailAddress || null,
        logoUrl: org[0].logoUrl || null,
      }
    });
  } catch (error) {
    console.error('[Organizations API] Error fetching current organization:', error);
    res.status(500).json({
      error: 'Failed to fetch organization',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get single organization
router.get('/:id', async (req: any, res) => {
  try {
    const id = parseInt(req.params.id);
    
    if (isNaN(id)) {
      return res.status(400).json({
        error: 'Invalid organization ID'
      });
    }
    
    const org = await db.select()
      .from(organizations)
      .where(eq(organizations.id, id))
      .limit(1);
    
    if (org.length === 0) {
      return res.status(404).json({
        error: 'Organization not found'
      });
    }
    
    res.json({
      success: true,
      organization: org[0]
    });
  } catch (error) {
    console.error('[Organizations API] Error fetching organization:', error);
    res.status(500).json({
      error: 'Failed to fetch organization',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Update organization
router.patch('/:id', async (req: any, res) => {
  try {
    const id = parseInt(req.params.id);
    
    if (isNaN(id)) {
      return res.status(400).json({
        error: 'Invalid organization ID'
      });
    }
    
    const { name, emailAddress, mcNumber, logoUrl } = req.body;
    
    // Build update object with only provided fields
    const updateData: any = { updatedAt: new Date() };
    if (name !== undefined) updateData.name = name;
    if (emailAddress !== undefined) updateData.emailAddress = emailAddress;
    if (mcNumber !== undefined) updateData.mcNumber = mcNumber;
    if (logoUrl !== undefined) updateData.logoUrl = logoUrl;
    
    const [updated] = await db.update(organizations)
      .set(updateData)
      .where(eq(organizations.id, id))
      .returning();
    
    if (!updated) {
      return res.status(404).json({
        error: 'Organization not found'
      });
    }
    
    res.json({
      success: true,
      organization: updated
    });
  } catch (error) {
    console.error('[Organizations API] Error updating organization:', error);
    res.status(500).json({
      error: 'Failed to update organization',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Generate CRM2 API Token for organization
router.post('/:id/crm2-token', async (req: any, res) => {
  try {
    const id = parseInt(req.params.id);
    
    if (isNaN(id)) {
      return res.status(400).json({
        error: 'Invalid organization ID'
      });
    }
    
    const token = generateApiToken();
    
    const [updated] = await db.update(organizations)
      .set({
        crm2ApiToken: token,
        updatedAt: new Date()
      })
      .where(eq(organizations.id, id))
      .returning();
    
    if (!updated) {
      return res.status(404).json({
        error: 'Organization not found'
      });
    }
    
    res.json({
      success: true,
      token,
      message: 'CRM2 API token generated successfully'
    });
  } catch (error) {
    console.error('[Organizations API] Error generating CRM2 token:', error);
    res.status(500).json({
      error: 'Failed to generate CRM2 token',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Revoke CRM2 API Token
router.delete('/:id/crm2-token', async (req: any, res) => {
  try {
    const id = parseInt(req.params.id);
    
    if (isNaN(id)) {
      return res.status(400).json({
        error: 'Invalid organization ID'
      });
    }
    
    const [updated] = await db.update(organizations)
      .set({
        crm2ApiToken: null,
        updatedAt: new Date()
      })
      .where(eq(organizations.id, id))
      .returning();
    
    if (!updated) {
      return res.status(404).json({
        error: 'Organization not found'
      });
    }
    
    res.json({
      success: true,
      message: 'CRM2 API token revoked successfully'
    });
  } catch (error) {
    console.error('[Organizations API] Error revoking CRM2 token:', error);
    res.status(500).json({
      error: 'Failed to revoke CRM2 token',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get CRM2 API Token status (without revealing the actual token)
router.get('/:id/crm2-token', async (req: any, res) => {
  try {
    const id = parseInt(req.params.id);
    
    if (isNaN(id)) {
      return res.status(400).json({
        error: 'Invalid organization ID'
      });
    }
    
    const [org] = await db.select({
      crm2ApiToken: organizations.crm2ApiToken
    })
      .from(organizations)
      .where(eq(organizations.id, id))
      .limit(1);
    
    if (!org) {
      return res.status(404).json({
        error: 'Organization not found'
      });
    }
    
    res.json({
      success: true,
      hasToken: !!org.crm2ApiToken,
      tokenPreview: org.crm2ApiToken ? `${org.crm2ApiToken.substring(0, 8)}...` : null
    });
  } catch (error) {
    console.error('[Organizations API] Error checking CRM2 token:', error);
    res.status(500).json({
      error: 'Failed to check CRM2 token',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;
