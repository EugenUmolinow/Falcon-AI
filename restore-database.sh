#!/bin/bash

# =================================================================
# Falcon AI TMS - Database Restore Script
# =================================================================
# This script restores a PostgreSQL database from a backup file
# Usage: ./restore-database.sh <backup_file.sql>

set -e

echo "🔄 Falcon AI TMS - Database Restore"
echo "===================================="

# Check if backup file argument is provided
if [ -z "$1" ]; then
    echo "❌ Error: No backup file specified"
    echo "Usage: ./restore-database.sh <backup_file.sql>"
    echo ""
    echo "Available backups:"
    ls -lh ./backups/*.sql* 2>/dev/null || echo "No backups found in ./backups/"
    exit 1
fi

BACKUP_FILE="$1"

# Check if file exists
if [ ! -f "$BACKUP_FILE" ]; then
    echo "❌ Error: Backup file not found: $BACKUP_FILE"
    exit 1
fi

# Check if DATABASE_URL is set
if [ -z "$DATABASE_URL" ]; then
    echo "❌ Error: DATABASE_URL environment variable not set"
    echo "💡 Set it with: export DATABASE_URL='postgresql://user:pass@host:port/dbname'"
    exit 1
fi

# Parse DATABASE_URL
DB_URL=$DATABASE_URL

# Extract connection details
if [[ $DB_URL =~ postgresql://([^:]+):([^@]+)@([^:]+):([^/]+)/([^?]+) ]]; then
    DB_USER="${BASH_REMATCH[1]}"
    DB_PASS="${BASH_REMATCH[2]}"
    DB_HOST="${BASH_REMATCH[3]}"
    DB_PORT="${BASH_REMATCH[4]}"
    DB_NAME="${BASH_REMATCH[5]}"
else
    echo "❌ Error: Could not parse DATABASE_URL"
    exit 1
fi

echo "📊 Database: $DB_NAME"
echo "🖥️  Host: $DB_HOST:$DB_PORT"
echo "👤 User: $DB_USER"
echo "📁 Backup file: $BACKUP_FILE"
echo ""

# Warning
echo "⚠️  WARNING: This will REPLACE all existing data in the database!"
echo "⚠️  Database: $DB_NAME on $DB_HOST"
echo ""
read -p "Are you sure you want to continue? (type 'yes' to confirm): " CONFIRM

if [ "$CONFIRM" != "yes" ]; then
    echo "❌ Restore cancelled"
    exit 1
fi

# Check if file is compressed
if [[ $BACKUP_FILE == *.gz ]]; then
    echo "🗜️  Detected compressed file, decompressing..."
    TEMP_FILE="${BACKUP_FILE%.gz}"
    gunzip -c $BACKUP_FILE > $TEMP_FILE
    RESTORE_FILE=$TEMP_FILE
else
    RESTORE_FILE=$BACKUP_FILE
fi

# Export password for psql
export PGPASSWORD=$DB_PASS

echo ""
echo "🔄 Restoring database..."
echo "⏳ This may take several minutes..."
echo ""

# Restore database
psql \
  -h $DB_HOST \
  -p $DB_PORT \
  -U $DB_USER \
  -d $DB_NAME \
  -f $RESTORE_FILE \
  --quiet

# Check if restore was successful
if [ $? -eq 0 ]; then
    echo ""
    echo "✅ Database restored successfully!"
    echo ""
    echo "📊 Verifying data..."
    
    # Count records in key tables
    echo "Checking table counts..."
    psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -c "
        SELECT 
            'users' as table_name, COUNT(*) as count FROM users
        UNION ALL
        SELECT 'offers', COUNT(*) FROM offers
        UNION ALL
        SELECT 'bids', COUNT(*) FROM bids
        UNION ALL
        SELECT 'orders', COUNT(*) FROM orders
        UNION ALL
        SELECT 'vehicles', COUNT(*) FROM vehicles
        UNION ALL
        SELECT 'drivers', COUNT(*) FROM drivers;
    "
    
    echo ""
    echo "✅ Restore complete!"
else
    echo ""
    echo "❌ Restore failed!"
    exit 1
fi

# Cleanup temporary file if created
if [ ! -z "$TEMP_FILE" ] && [ -f "$TEMP_FILE" ]; then
    rm $TEMP_FILE
    echo "🧹 Cleaned up temporary files"
fi

# Unset password
unset PGPASSWORD

echo ""
echo "💡 Next steps:"
echo "   1. Verify your data in the application"
echo "   2. Restart your application: npm run dev"
echo ""
