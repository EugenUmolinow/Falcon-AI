import bcrypt from 'bcrypt';
import { db } from '../server/db';
import { users } from '../shared/schema';
import { eq } from 'drizzle-orm';

async function createTestUser() {
  const email = 'dispatcher@falcontms.com';
  const password = 'password123';
  
  console.log('Creating test user...');
  console.log('Email:', email);
  console.log('Password:', password);
  
  try {
    // Check if user already exists
    const existingUser = await db.select().from(users).where(eq(users.email, email)).limit(1);
    
    if (existingUser.length > 0) {
      console.log('User already exists! Updating password...');
      
      // Hash password
      const hashedPassword = await bcrypt.hash(password, 10);
      
      // Update password
      await db.update(users)
        .set({ password: hashedPassword })
        .where(eq(users.email, email));
      
      console.log('✓ Password updated successfully!');
    } else {
      console.log('Creating new user...');
      
      // Hash password
      const hashedPassword = await bcrypt.hash(password, 10);
      
      // Create user
      await db.insert(users).values({
        email,
        password: hashedPassword,
        username: 'Test Dispatcher',
        role: 'dispatcher',
        licenseType: 'dispatcher',
        companyName: 'Falcon TMS',
        phoneNumber: '+1-555-0100',
      });
      
      console.log('✓ User created successfully!');
    }
    
    console.log('\nLogin credentials:');
    console.log('Email:', email);
    console.log('Password:', password);
    
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

createTestUser();
