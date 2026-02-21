#!/usr/bin/env tsx
/**
 * Database Backup Script for Falcon AI TMS
 * 
 * Creates a complete SQL dump of the PostgreSQL database
 * for disaster recovery purposes.
 * 
 * Usage:
 *   npm run backup           # Create backup with timestamp
 *   npm run backup:restore   # List available backups and restore
 */

import { execSync } from 'child_process';
import { writeFileSync, readFileSync, readdirSync, mkdirSync, existsSync } from 'fs';
import { join } from 'path';

const BACKUP_DIR = join(process.cwd(), 'backups');
const DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL) {
  console.error('❌ DATABASE_URL environment variable is not set');
  process.exit(1);
}

// Ensure backup directory exists
if (!existsSync(BACKUP_DIR)) {
  mkdirSync(BACKUP_DIR, { recursive: true });
}

function createBackup() {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
  const filename = `falcon-tms-backup-${timestamp}.sql`;
  const filepath = join(BACKUP_DIR, filename);

  console.log('🔄 Creating database backup...');
  console.log(`📁 Output: ${filepath}`);

  try {
    // Use pg_dump to create SQL dump
    // Format: plain SQL file with all schema and data
    const command = `pg_dump "${DATABASE_URL}" --clean --if-exists --no-owner --no-privileges > "${filepath}"`;
    
    execSync(command, { 
      stdio: 'inherit',
      shell: '/bin/bash'
    });

    const stats = require('fs').statSync(filepath);
    const fileSizeMB = (stats.size / (1024 * 1024)).toFixed(2);

    console.log('✅ Backup created successfully!');
    console.log(`📊 Size: ${fileSizeMB} MB`);
    console.log(`📍 Location: ${filepath}`);
    
    // Create metadata file
    const metadataFile = filepath.replace('.sql', '.json');
    const metadata = {
      timestamp: new Date().toISOString(),
      filename,
      size: stats.size,
      sizeMB: fileSizeMB,
      databaseUrl: DATABASE_URL.replace(/:[^:@]+@/, ':****@'), // Hide password
    };
    
    writeFileSync(metadataFile, JSON.stringify(metadata, null, 2));
    console.log(`📝 Metadata: ${metadataFile}`);

    return filepath;
  } catch (error: any) {
    console.error('❌ Backup failed:', error.message);
    process.exit(1);
  }
}

function listBackups() {
  console.log('\n📦 Available backups:\n');
  
  if (!existsSync(BACKUP_DIR)) {
    console.log('No backups found. Run "npm run backup" to create one.');
    return [];
  }

  const files = readdirSync(BACKUP_DIR)
    .filter(f => f.endsWith('.sql'))
    .sort()
    .reverse();

  if (files.length === 0) {
    console.log('No backups found. Run "npm run backup" to create one.');
    return [];
  }

  files.forEach((file, index) => {
    const filepath = join(BACKUP_DIR, file);
    const stats = require('fs').statSync(filepath);
    const sizeMB = (stats.size / (1024 * 1024)).toFixed(2);
    const metadataPath = filepath.replace('.sql', '.json');
    
    let metadata: any = {};
    if (existsSync(metadataPath)) {
      metadata = JSON.parse(readFileSync(metadataPath, 'utf-8'));
    }

    console.log(`  ${index + 1}. ${file}`);
    console.log(`     📅 Created: ${metadata.timestamp || stats.mtime.toISOString()}`);
    console.log(`     📊 Size: ${sizeMB} MB`);
    console.log('');
  });

  return files;
}

function restoreBackup(filename: string) {
  const filepath = join(BACKUP_DIR, filename);
  
  if (!existsSync(filepath)) {
    console.error(`❌ Backup file not found: ${filename}`);
    process.exit(1);
  }

  console.log('⚠️  WARNING: This will DROP all existing tables and restore from backup!');
  console.log(`📁 Restoring from: ${filename}`);
  console.log('\n🕐 Starting restoration in 3 seconds... (Press Ctrl+C to cancel)');
  
  // Wait 3 seconds
  execSync('sleep 3');

  try {
    console.log('🔄 Restoring database...');
    
    const command = `psql "${DATABASE_URL}" < "${filepath}"`;
    execSync(command, {
      stdio: 'inherit',
      shell: '/bin/bash'
    });

    console.log('✅ Database restored successfully!');
    console.log('🔄 Please restart your application to ensure all connections are refreshed.');
  } catch (error: any) {
    console.error('❌ Restore failed:', error.message);
    process.exit(1);
  }
}

// Main execution
const args = process.argv.slice(2);
const command = args[0];

if (command === 'restore') {
  const backups = listBackups();
  
  if (backups.length === 0) {
    process.exit(1);
  }

  console.log('Enter the number of the backup to restore (or press Ctrl+C to cancel):');
  
  // Read from stdin
  process.stdin.setRawMode(true);
  process.stdin.resume();
  process.stdin.setEncoding('utf-8');
  
  let input = '';
  process.stdin.on('data', (key) => {
    if (key === '\u0003') { // Ctrl+C
      process.exit();
    }
    
    if (key === '\r' || key === '\n') {
      const index = parseInt(input.trim()) - 1;
      
      if (index >= 0 && index < backups.length) {
        process.stdin.setRawMode(false);
        process.stdin.pause();
        restoreBackup(backups[index]);
      } else {
        console.log('\n❌ Invalid selection');
        process.exit(1);
      }
    } else {
      input += key;
      process.stdout.write(key);
    }
  });
} else if (command === 'list') {
  listBackups();
} else {
  // Default: create backup
  createBackup();
}
