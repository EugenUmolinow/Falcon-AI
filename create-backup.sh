#!/bin/bash

# =================================================================
# Falcon AI TMS - Quick Database Backup
# =================================================================
# Creates a backup from the current Replit database
# Usage: ./create-backup.sh

set -e

echo "📦 Creating database backup from Replit environment..."
echo ""

# Check if we're in Replit environment
if [ -z "$DATABASE_URL" ]; then
    # Try to load from .env
    if [ -f .env ]; then
        export $(cat .env | grep DATABASE_URL | xargs)
    fi
fi

if [ -z "$DATABASE_URL" ]; then
    echo "❌ Error: DATABASE_URL not found"
    echo "Make sure you're running this in the Replit environment"
    exit 1
fi

# Create backups directory
mkdir -p ./backups

# Generate filename with timestamp
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_FILE="./backups/falcon_tms_${TIMESTAMP}.sql"

echo "📊 Extracting database schema and data..."
echo "📁 Output: $BACKUP_FILE"
echo ""

# Use pg_dump with direct connection string
echo "🔄 Running pg_dump..."
pg_dump "$DATABASE_URL" \
  --no-owner \
  --no-acl \
  --clean \
  --if-exists \
  --format=plain \
  --file=$BACKUP_FILE \
  --verbose

if [ $? -eq 0 ]; then
    FILE_SIZE=$(du -h "$BACKUP_FILE" | cut -f1)
    echo ""
    echo "✅ Backup created successfully!"
    echo "📁 File: $BACKUP_FILE"
    echo "📊 Size: $FILE_SIZE"
    echo ""
    
    # Count lines in backup
    LINE_COUNT=$(wc -l < "$BACKUP_FILE")
    echo "📄 Lines: $LINE_COUNT"
    
    # Show first few lines of schema
    echo ""
    echo "📋 Backup preview (first 20 lines):"
    head -n 20 "$BACKUP_FILE"
    
    echo ""
    echo "💾 Backup file ready for download!"
    echo ""
    echo "📥 To download from Replit:"
    echo "   1. Open the Files pane"
    echo "   2. Navigate to backups/ folder"
    echo "   3. Right-click on the .sql file"
    echo "   4. Select 'Download'"
    echo ""
    echo "🗜️  To compress:"
    echo "   gzip $BACKUP_FILE"
else
    echo "❌ Backup failed!"
    exit 1
fi
