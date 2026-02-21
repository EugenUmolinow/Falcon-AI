import { db } from "../db";
import { users } from "../../shared/schema";
import bcrypt from "bcrypt";

/**
 * Create admin users for Organizations #1 and #2
 * Usage: tsx server/scripts/create-users.ts
 */
async function createUsers() {
  try {
    console.log('Creating admin users...\n');

    // User 1: admin@falcontms.com for Org #1
    const password1 = 'SAD_1986';
    const hashedPassword1 = await bcrypt.hash(password1, 10);
    
    const [user1] = await db.insert(users).values({
      organizationId: 1,
      username: 'admin',
      email: 'admin@falcontms.com',
      password: hashedPassword1,
      role: 'admin',
      licenseType: 'admin',
      companyName: 'Falcon TMS',
    }).returning();

    console.log(`✓ Created: admin@falcontms.com`);
    console.log(`  Organization: #1 (Default Organization)`);
    console.log(`  Username: admin`);
    console.log(`  Password: ${password1}`);
    console.log(`  License: admin\n`);

    // User 2: max@redmaxllc.com for Org #2
    const password2 = 'RedMax2025!';
    const hashedPassword2 = await bcrypt.hash(password2, 10);
    
    const [user2] = await db.insert(users).values({
      organizationId: 2,
      username: 'max',
      email: 'max@redmaxllc.com',
      password: hashedPassword2,
      role: 'admin',
      licenseType: 'admin',
      companyName: 'RedMax LLC',
    }).returning();

    console.log(`✓ Created: max@redmaxllc.com`);
    console.log(`  Organization: #2 (RedMax LLC)`);
    console.log(`  Username: max`);
    console.log(`  Password: ${password2}`);
    console.log(`  License: admin\n`);

    console.log('✓ All users created successfully!');
    process.exit(0);
  } catch (error: any) {
    if (error.code === '23505') {
      console.error('✗ Users already exist (duplicate email or username)');
    } else {
      console.error('✗ Creation failed:', error.message);
    }
    process.exit(1);
  }
}

createUsers();
