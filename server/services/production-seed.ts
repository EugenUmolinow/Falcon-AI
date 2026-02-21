/**
 * Production Database Seed Service
 * 
 * Safely seeds essential data for production deployment.
 * This should be run once after initial deployment to populate
 * default organization and admin user.
 */

import { db } from '../db';
import { organizations, users } from '../../shared/schema';
import { eq } from 'drizzle-orm';
import bcrypt from 'bcrypt';

export interface ProductionSeedResult {
  success: boolean;
  message: string;
  data?: {
    organizationCreated: boolean;
    adminUserCreated: boolean;
    organizationId?: number;
    userId?: number;
  };
  error?: string;
}

/**
 * Seed production database with essential data
 * - Creates Default Organization (ID=1)
 * - Creates Admin User with credentials from environment variables
 * 
 * Environment variables required:
 * - ADMIN_EMAIL: Email for admin user
 * - ADMIN_PASSWORD: Password for admin user (will be hashed)
 * - ADMIN_USERNAME: Username for admin user (optional, defaults to "admin")
 */
export async function seedProductionData(): Promise<ProductionSeedResult> {
  try {
    console.log('[Production Seed] Starting production database seeding...');

    let organizationCreated = false;
    let adminUserCreated = false;
    let organizationId: number | undefined;
    let userId: number | undefined;

    // Step 1: Check/Create Default Organization
    const existingOrgs = await db.select().from(organizations).where(eq(organizations.id, 1)).limit(1);
    
    if (existingOrgs.length === 0) {
      console.log('[Production Seed] Creating Default Organization...');
      
      const [newOrg] = await db.insert(organizations).values({
        name: 'Falcon TMS',
        emailAddress: process.env.ADMIN_EMAIL || 'admin@falcon-tms.com',
        isActive: true,
      }).returning();
      
      organizationId = newOrg.id;
      organizationCreated = true;
      console.log(`[Production Seed] ✓ Created organization: ${newOrg.name} (ID: ${newOrg.id})`);
    } else {
      organizationId = existingOrgs[0].id;
      console.log(`[Production Seed] ✓ Organization already exists (ID: ${organizationId})`);
    }

    // Step 2: Check/Create Admin User
    const adminEmail = process.env.ADMIN_EMAIL;
    const adminPassword = process.env.ADMIN_PASSWORD;
    const adminUsername = process.env.ADMIN_USERNAME || 'admin';

    if (!adminEmail || !adminPassword) {
      return {
        success: false,
        message: 'Missing ADMIN_EMAIL or ADMIN_PASSWORD environment variables',
        error: 'Set ADMIN_EMAIL and ADMIN_PASSWORD in deployment secrets',
      };
    }

    const existingAdmin = await db.select()
      .from(users)
      .where(eq(users.email, adminEmail))
      .limit(1);

    if (existingAdmin.length === 0) {
      console.log('[Production Seed] Creating Admin User...');
      
      const hashedPassword = await bcrypt.hash(adminPassword, 10);
      
      const [newUser] = await db.insert(users).values({
        organizationId: organizationId!,
        username: adminUsername,
        email: adminEmail,
        password: hashedPassword,
        role: 'admin',
        licenseType: 'full',
        companyName: 'Falcon TMS',
      }).returning();
      
      userId = newUser.id;
      adminUserCreated = true;
      console.log(`[Production Seed] ✓ Created admin user: ${newUser.email} (ID: ${newUser.id})`);
    } else {
      userId = existingAdmin[0].id;
      console.log(`[Production Seed] ✓ Admin user already exists (ID: ${userId})`);
    }

    // Summary
    const message = `Production seed completed: ${
      organizationCreated ? 'Organization created' : 'Organization exists'
    }, ${
      adminUserCreated ? 'Admin user created' : 'Admin user exists'
    }`;

    console.log(`[Production Seed] ${message}`);

    return {
      success: true,
      message,
      data: {
        organizationCreated,
        adminUserCreated,
        organizationId,
        userId,
      },
    };

  } catch (error: any) {
    console.error('[Production Seed] Error seeding production data:', error);
    return {
      success: false,
      message: 'Failed to seed production data',
      error: error.message,
    };
  }
}

/**
 * Check if production database needs seeding
 * Returns true if essential data is missing
 */
export async function needsProductionSeed(): Promise<boolean> {
  try {
    // Check if Default Organization exists
    const orgs = await db.select().from(organizations).where(eq(organizations.id, 1)).limit(1);
    if (orgs.length === 0) {
      return true;
    }

    // Check if any admin user exists
    const admins = await db.select()
      .from(users)
      .where(eq(users.role, 'admin'))
      .limit(1);
    
    return admins.length === 0;
  } catch (error) {
    console.error('[Production Seed] Error checking seed status:', error);
    return false;
  }
}
