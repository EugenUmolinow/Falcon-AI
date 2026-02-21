#!/bin/bash

# =================================================================
# Falcon AI TMS - Database Backup Script
# =================================================================
# This script creates a complete PostgreSQL database dump
# Usage: ./backup-database.sh [output_filename]

set -e

echo "📦 Falcon AI TMS - Database Backup"
echo "=================================="

# Check if DATABASE_URL is set
if [ -z "$DATABASE_URL" ]; then
    echo "❌ Error: DATABASE_URL environment variable not set"
    echo "💡 Set it with: export DATABASE_URL='postgresql://user:pass@host:port/dbname'"
    exit 1
fi

# Parse DATABASE_URL
# Format: postgresql://username:password@host:port/database
DB_URL=$DATABASE_URL

# Extract connection details using regex
if [[ $DB_URL =~ postgresql://([^:]+):([^@]+)@([^:]+):([^/]+)/([^?]+) ]]; then
    DB_USER="${BASH_REMATCH[1]}"
    DB_PASS="${BASH_REMATCH[2]}"
    DB_HOST="${BASH_REMATCH[3]}"
    DB_PORT="${BASH_REMATCH[4]}"
    DB_NAME="${BASH_REMATCH[5]}"
else
    echo "❌ Error: Could not parse DATABASE_URL"
    echo "Expected format: postgresql://user:pass@host:port/dbname"
    exit 1
fi

# Create backup directory if it doesn't exist
BACKUP_DIR="./backups"
mkdir -p $BACKUP_DIR

# Generate filename with timestamp
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
if [ -z "$1" ]; then
    FILENAME="falcon_tms_backup_${TIMESTAMP}.sql"
else
    FILENAME="$1"
fi

OUTPUT_FILE="${BACKUP_DIR}/${FILENAME}"

echo "📊 Database: $DB_NAME"
echo "🖥️  Host: $DB_HOST:$DB_PORT"
echo "👤 User: $DB_USER"
echo "📁 Output: $OUTPUT_FILE"
echo ""

# Export password for pg_dump
export PGPASSWORD=$DB_PASS

# Create SQL dump
echo "🔄 Creating database dump..."
pg_dump \
  -h $DB_HOST \
  -p $DB_PORT \
  -U $DB_USER \
  -d $DB_NAME \
  --no-owner \
  --no-acl \
  --clean \
  --if-exists \
  --format=plain \
  --file=$OUTPUT_FILE

# Check if dump was successful
if [ $? -eq 0 ]; then
    # Get file size
    FILE_SIZE=$(du -h "$OUTPUT_FILE" | cut -f1)
    
    echo ""
    echo "✅ Backup completed successfully!"
    echo "📁 File: $OUTPUT_FILE"
    echo "📊 Size: $FILE_SIZE"
    echo ""
    echo "💡 To restore this backup, run:"
    echo "   ./restore-database.sh $OUTPUT_FILE"
    echo ""
    echo "💡 To compress the backup:"
    echo "   gzip $OUTPUT_FILE"
else
    echo ""
    echo "❌ Backup failed!"
    exit 1
fi

# Unset password
unset PGPASSWORD

# Optional: Create compressed backup
read -p "🗜️  Compress backup with gzip? (y/n): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo "🔄 Compressing..."
    gzip $OUTPUT_FILE
    COMPRESSED_SIZE=$(du -h "${OUTPUT_FILE}.gz" | cut -f1)
    echo "✅ Compressed to: ${OUTPUT_FILE}.gz"
    echo "📊 Compressed size: $COMPRESSED_SIZE"
fi

echo ""
echo "✅ Backup process complete!"
