/**
 * Admin Routes - Protected administrative endpoints
 * 
 * These routes are only accessible to admin users and should be
 * used with caution, especially in production environments.
 */

import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';
import { seedProductionData, needsProductionSeed } from '../services/production-seed';

const router = Router();

/**
 * POST /api/admin/init-production
 * PUBLIC endpoint for initial production database setup
 * 
 * ⚠️ SECURITY: This endpoint is ONLY accessible when database is empty
 * After first successful seed, it automatically becomes unavailable
 * 
 * This endpoint:
 * - Does NOT require authentication (first-time setup only)
 * - Checks if database is empty (organizations table)
 * - Creates Default Organization (ID=1)
 * - Creates Admin User from env vars (ADMIN_EMAIL, ADMIN_PASSWORD)
 * - Returns 403 if database already initialized
 * 
 * Usage: 
 *   curl -X POST https://your-app.replit.app/api/admin/init-production
 */
router.post('/init-production', async (req, res) => {
  try {
    console.log('[Admin Init] Public initialization endpoint called');
    
    // SECURITY CHECK: Only allow if database is completely empty
    const needsSeed = await needsProductionSeed();
    
    if (!needsSeed) {
      console.log('[Admin Init] ✗ Database already initialized - access denied');
      return res.status(403).json({
        success: false,
        error: 'Database already initialized',
        message: 'This endpoint is only available for first-time setup. Please use /api/auth/login to access the system.',
        hint: 'If you need to reset the database, please contact support or use database management tools.',
      });
    }
    
    console.log('[Admin Init] ✓ Database is empty - proceeding with initialization');
    
    // Check environment variables
    if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) {
      console.error('[Admin Init] ✗ Missing ADMIN_EMAIL or ADMIN_PASSWORD environment variables');
      return res.status(500).json({
        success: false,
        error: 'Missing configuration',
        message: 'ADMIN_EMAIL and ADMIN_PASSWORD must be set in deployment secrets',
        hint: 'Add these secrets in Replit Deployments → Secrets section',
      });
    }
    
    // Execute seed
    console.log('[Admin Init] Starting production seed...');
    const result = await seedProductionData();
    
    if (result.success) {
      console.log('[Admin Init] ✓ Production initialized successfully');
      res.json({
        success: true,
        message: 'Production database initialized successfully! 🎉',
        instructions: [
          '1. Your admin account has been created',
          `2. Login at: /api/auth/login`,
          `3. Email: ${process.env.ADMIN_EMAIL}`,
          '4. Use the password you set in ADMIN_PASSWORD environment variable',
          '5. This initialization endpoint is now disabled for security',
        ],
        data: result.data,
      });
    } else {
      console.error('[Admin Init] ✗ Seed failed:', result.error);
      res.status(500).json({
        success: false,
        message: result.message,
        error: result.error,
      });
    }
  } catch (error: any) {
    console.error('[Admin Init] Fatal error during initialization:', error);
    res.status(500).json({
      success: false,
      error: 'Initialization failed',
      message: error.message,
      hint: 'Check deployment logs for details',
    });
  }
});

// All admin routes below require authentication and admin role
router.use(authMiddleware);

router.use((req, res, next) => {
  const user = (req as any).user;
  
  if (!user || (user.licenseType !== 'admin' && user.licenseType !== 'full')) {
    return res.status(403).json({ 
      error: 'Forbidden', 
      message: 'Admin or full license required' 
    });
  }
  
  next();
});

/**
 * GET /api/admin/seed-status
 * Check if production database needs initial seeding
 */
router.get('/seed-status', async (req, res) => {
  try {
    const needsSeed = await needsProductionSeed();
    
    res.json({
      needsSeed,
      message: needsSeed 
        ? 'Production database needs seeding (missing organization or admin user)'
        : 'Production database already seeded',
    });
  } catch (error: any) {
    console.error('[Admin] Error checking seed status:', error);
    res.status(500).json({ error: 'Failed to check seed status' });
  }
});

/**
 * POST /api/admin/seed-production
 * Seed production database with essential data
 * 
 * This endpoint:
 * - Creates Default Organization (ID=1) if missing
 * - Creates Admin User using ADMIN_EMAIL/ADMIN_PASSWORD env vars if missing
 * - Is safe to call multiple times (idempotent)
 * - Requires admin authentication
 * 
 * Environment variables required:
 * - ADMIN_EMAIL: Email for admin user
 * - ADMIN_PASSWORD: Password for admin user
 * - ADMIN_USERNAME: Username for admin user (optional, defaults to "admin")
 */
router.post('/seed-production', async (req, res) => {
  try {
    console.log('[Admin] Production seed requested by admin user');
    
    // Check if running in production
    if (process.env.NODE_ENV !== 'production') {
      return res.status(400).json({ 
        error: 'This endpoint is only available in production environment',
        hint: 'Use development seed scripts for local testing',
      });
    }

    // Execute seed
    const result = await seedProductionData();
    
    if (result.success) {
      res.json({
        success: true,
        message: result.message,
        data: result.data,
      });
    } else {
      res.status(400).json({
        success: false,
        message: result.message,
        error: result.error,
      });
    }
  } catch (error: any) {
    console.error('[Admin] Error seeding production:', error);
    res.status(500).json({ 
      error: 'Failed to seed production database',
      details: error.message,
    });
  }
});

/**
 * GET /api/admin/health
 * Admin health check endpoint
 */
router.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    environment: process.env.NODE_ENV || 'development',
    user: (req as any).user?.email,
    timestamp: new Date().toISOString(),
  });
});

export default router;
