#!/bin/bash

# =================================================================
# Falcon AI TMS - Docker Deployment Script
# =================================================================
# This script automates Docker deployment
# Usage: ./deploy-docker.sh

set -e

echo "🚀 Falcon AI TMS - Docker Deployment"
echo "===================================="

# Check if .env file exists
if [ ! -f .env ]; then
    echo "❌ Error: .env file not found!"
    echo "📝 Please copy .env.example to .env and fill in your values"
    exit 1
fi

# Load environment variables
export $(cat .env | grep -v '^#' | xargs)

# Check required environment variables
required_vars=(
    "DATABASE_URL"
    "SESSION_SECRET"
    "GOOGLE_MAPS_API_KEY"
    "GOOGLE_AI_API_KEY"
    "GOOGLE_CLIENT_ID"
    "GOOGLE_CLIENT_SECRET"
)

for var in "${required_vars[@]}"; do
    if [ -z "${!var}" ]; then
        echo "❌ Error: $var is not set in .env file"
        exit 1
    fi
done

echo "✅ Environment variables validated"

# Build Docker images
echo "🔨 Building Docker images..."
docker-compose build

# Stop existing containers
echo "🛑 Stopping existing containers..."
docker-compose down

# Start containers
echo "🚀 Starting containers..."
docker-compose up -d

# Wait for database to be ready
echo "⏳ Waiting for database to be ready..."
sleep 5

# Run database migrations
echo "📊 Running database migrations..."
docker-compose exec -T app npm run db:push

# Check if containers are running
echo "🔍 Checking container status..."
docker-compose ps

# Show logs
echo "📋 Recent logs:"
docker-compose logs --tail=50

echo ""
echo "✅ Deployment complete!"
echo "🌐 Application should be running at: http://localhost:5000"
echo "📊 View logs: docker-compose logs -f app"
echo "🛑 Stop: docker-compose down"
echo "🔄 Restart: docker-compose restart app"
