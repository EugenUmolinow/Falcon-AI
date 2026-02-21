# Falcon AI TMS - Migration Documentation

Complete documentation for migrating the Falcon AI Transportation Management System from Replit to another hosting environment.

## Table of Contents

1. [System Requirements](#system-requirements)
2. [NPM Dependencies](#npm-dependencies)
3. [System Dependencies](#system-dependencies)
4. [Environment Variables](#environment-variables)
5. [Database Setup](#database-setup)
6. [External Services Configuration](#external-services-configuration)
7. [Build & Deployment](#build--deployment)
8. [Troubleshooting](#troubleshooting)

---

## System Requirements

### Runtime Environment
- **Node.js**: v20.x (LTS)
- **PostgreSQL**: 16.x
- **npm**: 10.x or higher
- **Operating System**: Linux (Ubuntu 22.04+ recommended), macOS, or Windows with WSL2

### Hardware Requirements (Minimum)
- **CPU**: 2 cores
- **RAM**: 4GB
- **Storage**: 10GB SSD
- **Network**: Stable internet connection for external API calls

### Hardware Requirements (Recommended for Production)
- **CPU**: 4+ cores
- **RAM**: 8GB+
- **Storage**: 50GB+ SSD
- **Network**: High-speed connection with low latency

---

## NPM Dependencies

### Production Dependencies (102 packages)

#### UI Framework & Components
```json
{
  "@emotion/react": "^11.14.0",
  "@emotion/styled": "^11.14.1",
  "@mui/icons-material": "^7.3.4",
  "@mui/joy": "^5.0.0-beta.52",
  "@radix-ui/react-accordion": "^1.2.4",
  "@radix-ui/react-alert-dialog": "^1.1.7",
  "@radix-ui/react-aspect-ratio": "^1.1.3",
  "@radix-ui/react-avatar": "^1.1.4",
  "@radix-ui/react-checkbox": "^1.1.5",
  "@radix-ui/react-collapsible": "^1.1.4",
  "@radix-ui/react-context-menu": "^2.2.7",
  "@radix-ui/react-dialog": "^1.1.7",
  "@radix-ui/react-dropdown-menu": "^2.1.7",
  "@radix-ui/react-hover-card": "^1.1.7",
  "@radix-ui/react-label": "^2.1.3",
  "@radix-ui/react-menubar": "^1.1.7",
  "@radix-ui/react-navigation-menu": "^1.2.6",
  "@radix-ui/react-popover": "^1.1.7",
  "@radix-ui/react-progress": "^1.1.3",
  "@radix-ui/react-radio-group": "^1.2.4",
  "@radix-ui/react-scroll-area": "^1.2.4",
  "@radix-ui/react-select": "^2.1.7",
  "@radix-ui/react-separator": "^1.1.3",
  "@radix-ui/react-slider": "^1.2.4",
  "@radix-ui/react-slot": "^1.2.0",
  "@radix-ui/react-switch": "^1.1.4",
  "@radix-ui/react-tabs": "^1.1.4",
  "@radix-ui/react-toast": "^1.2.7",
  "@radix-ui/react-toggle": "^1.1.3",
  "@radix-ui/react-toggle-group": "^1.1.3",
  "@radix-ui/react-tooltip": "^1.2.0"
}
```

#### React Core & State Management
```json
{
  "react": "^18.3.1",
  "react-dom": "^18.3.1",
  "react-hook-form": "^7.55.0",
  "@hookform/resolvers": "^3.10.0",
  "@tanstack/react-query": "^5.60.5",
  "wouter": "^3.3.5",
  "framer-motion": "^11.13.1",
  "embla-carousel-react": "^8.6.0",
  "react-day-picker": "^8.10.1",
  "react-icons": "^5.4.0",
  "react-resizable-panels": "^2.1.7"
}
```

#### Backend & Server
```json
{
  "express": "^4.21.2",
  "express-session": "^1.18.1",
  "connect-pg-simple": "^10.0.0",
  "cors": "^2.8.5",
  "ws": "^8.18.0",
  "bcrypt": "^6.0.0",
  "passport": "^0.7.0",
  "passport-local": "^1.0.0",
  "memorystore": "^1.6.7",
  "multer": "^2.0.2"
}
```

#### Database & ORM
```json
{
  "@neondatabase/serverless": "^0.10.4",
  "drizzle-orm": "^0.39.1",
  "drizzle-zod": "^0.7.0"
}
```

#### AI & Machine Learning
```json
{
  "@google/generative-ai": "^0.24.1"
}
```

#### Google Cloud Services
```json
{
  "@google-cloud/storage": "^7.17.2",
  "google-auth-library": "^10.5.0",
  "googleapis": "^164.1.0"
}
```

#### Maps & Geolocation
```json
{
  "@vis.gl/react-google-maps": "^1.6.1",
  "@mapbox/polyline": "^1.2.1",
  "@types/google.maps": "^3.58.1",
  "@types/mapbox__polyline": "^1.0.5"
}
```

#### File Upload & Management
```json
{
  "@uppy/aws-s3": "^5.0.2",
  "@uppy/core": "^5.1.1",
  "@uppy/dashboard": "^5.0.3",
  "@uppy/react": "^5.1.1",
  "adm-zip": "^0.5.16"
}
```

#### Utilities & Validation
```json
{
  "axios": "^1.12.2",
  "zod": "^3.24.2",
  "zod-validation-error": "^3.4.0",
  "nanoid": "^5.1.6",
  "date-fns": "^3.6.0",
  "class-variance-authority": "^0.7.1",
  "clsx": "^2.1.1",
  "cmdk": "^1.1.1",
  "input-otp": "^1.4.2",
  "lucide-react": "^0.453.0",
  "next-themes": "^0.4.6",
  "tailwind-merge": "^2.6.0",
  "tailwindcss-animate": "^1.0.7",
  "tw-animate-css": "^1.2.5",
  "vaul": "^1.1.2",
  "recharts": "^2.15.2"
}
```

#### TypeScript Type Definitions
```json
{
  "@types/bcrypt": "^6.0.0",
  "@types/connect-pg-simple": "^7.0.3",
  "@types/cors": "^2.8.19",
  "@types/dom-speech-recognition": "^0.0.7",
  "@types/express": "4.17.21",
  "@types/express-session": "^1.18.0",
  "@types/multer": "^2.0.0",
  "@types/node": "20.16.11",
  "@types/passport": "^1.0.16",
  "@types/passport-local": "^1.0.38",
  "@types/react": "^18.3.11",
  "@types/react-dom": "^18.3.1",
  "@types/ws": "^8.5.13"
}
```

### Development Dependencies
```json
{
  "@replit/vite-plugin-cartographer": "^0.3.1",
  "@replit/vite-plugin-dev-banner": "^0.1.1",
  "@replit/vite-plugin-runtime-error-modal": "^0.0.3",
  "@tailwindcss/typography": "^0.5.15",
  "@tailwindcss/vite": "^4.1.3",
  "@vitejs/plugin-react": "^4.7.0",
  "autoprefixer": "^10.4.20",
  "drizzle-kit": "^0.31.4",
  "esbuild": "^0.25.0",
  "postcss": "^8.4.47",
  "tailwindcss": "^3.4.17",
  "tsx": "^4.20.5",
  "typescript": "5.6.3",
  "vite": "^5.4.20"
}
```

### Optional Dependencies
```json
{
  "bufferutil": "^4.0.8"
}
```

---

## System Dependencies

### Required System Packages
```bash
# Node.js runtime
nodejs-20

# PostgreSQL database
postgresql-16

# Web server capabilities
nginx (optional, for reverse proxy)

# System utilities
jq  # JSON processor for CLI operations
```

### Installation Commands

#### Ubuntu/Debian
```bash
# Add Node.js 20.x repository
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -

# Install Node.js
sudo apt-get update
sudo apt-get install -y nodejs

# Install PostgreSQL 16
sudo sh -c 'echo "deb http://apt.postgresql.org/pub/repos/apt $(lsb_release -cs)-pgdg main" > /etc/apt/sources.list.d/pgdg.list'
wget --quiet -O - https://www.postgresql.org/media/keys/ACCC4CF8.asc | sudo apt-key add -
sudo apt-get update
sudo apt-get install -y postgresql-16

# Install system utilities
sudo apt-get install -y jq build-essential python3
```

#### macOS
```bash
# Install Homebrew if not already installed
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# Install Node.js 20
brew install node@20
brew link node@20

# Install PostgreSQL 16
brew install postgresql@16
brew services start postgresql@16

# Install utilities
brew install jq
```

#### Docker Alternative
```dockerfile
FROM node:20-alpine

# Install PostgreSQL client and system dependencies
RUN apk add --no-cache postgresql16-client jq python3 make g++

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production

# Copy application files
COPY . .

# Build application
RUN npm run build

# Expose port
EXPOSE 5000

# Start command
CMD ["npm", "start"]
```

---

## Environment Variables

### Required Variables

#### Database Configuration
```bash
# PostgreSQL connection string
# Format: postgresql://username:password@host:port/database?sslmode=require
DATABASE_URL="postgresql://user:password@localhost:5432/falcon_tms"
```

#### Server Configuration
```bash
# Application port (default: 5000)
PORT="5000"

# Node environment (development | production)
NODE_ENV="production"

# Session secret for express-session (generate a random 32+ character string)
SESSION_SECRET="your-super-secret-session-key-min-32-chars"
```

#### Google Cloud Services
```bash
# Google Maps API Key
# Get from: https://console.cloud.google.com/apis/credentials
# Enable APIs: Maps JavaScript API, Geocoding API, Directions API
GOOGLE_MAPS_API_KEY="AIza..."

# Google AI (Gemini) API Key
# Get from: https://makersuite.google.com/app/apikey
GOOGLE_AI_API_KEY="AIza..."

# Google OAuth2 Credentials (for Gmail integration)
# Get from: https://console.cloud.google.com/apis/credentials
GOOGLE_CLIENT_ID="123456789-abc...apps.googleusercontent.com"
GOOGLE_CLIENT_SECRET="GOCSPX-..."

# Google OAuth2 Redirect URI
# Format: https://your-domain.com/api/gmail/callback
GOOGLE_REDIRECT_URI="https://yourdomain.com/api/gmail/callback"
```

#### Object Storage (Google Cloud Storage)
```bash
# Default bucket ID for file storage
DEFAULT_OBJECT_STORAGE_BUCKET_ID="your-bucket-name"

# Public object search paths (comma-separated)
PUBLIC_OBJECT_SEARCH_PATHS="public,assets"

# Private object directory for driver/vehicle documents
PRIVATE_OBJECT_DIR=".private"
```

### Optional Variables

#### Email Service (SendGrid)
```bash
# SendGrid API Key (for email notifications)
# Get from: https://app.sendgrid.com/settings/api_keys
SENDGRID_API_KEY="SG...."

# Email sender configuration
SMTP_FROM_EMAIL="dispatch@yourcompany.com"
SMTP_FROM_NAME="Falcon AI TMS"
COMPANY_PHONE="(555) 123-4567"
```

#### External API Integration
```bash
# Carrier pricing API URL (if using external pricing service)
CARRIER_PRICING_API_URL="https://your-pricing-api.com"
```

#### Frontend Environment Variables
```bash
# Vite frontend variables (prefix with VITE_)
VITE_GOOGLE_MAPS_API_KEY="AIza..."  # Same as GOOGLE_MAPS_API_KEY
VITE_API_URL="/api"  # API base URL (optional, defaults to /api)
```

### Environment File Template (.env)
```bash
# Database
DATABASE_URL="postgresql://user:password@localhost:5432/falcon_tms"

# Server
PORT="5000"
NODE_ENV="production"
SESSION_SECRET="generate-a-random-32-character-string-here"

# Google Cloud Services
GOOGLE_MAPS_API_KEY="your-maps-api-key"
GOOGLE_AI_API_KEY="your-gemini-api-key"
GOOGLE_CLIENT_ID="your-oauth-client-id"
GOOGLE_CLIENT_SECRET="your-oauth-client-secret"
GOOGLE_REDIRECT_URI="https://yourdomain.com/api/gmail/callback"

# Object Storage
DEFAULT_OBJECT_STORAGE_BUCKET_ID="your-gcs-bucket-name"
PUBLIC_OBJECT_SEARCH_PATHS="public,assets"
PRIVATE_OBJECT_DIR=".private"

# Email (Optional)
SENDGRID_API_KEY="your-sendgrid-api-key"
SMTP_FROM_EMAIL="dispatch@yourcompany.com"
SMTP_FROM_NAME="Falcon AI TMS"
COMPANY_PHONE="(555) 123-4567"

# Frontend
VITE_GOOGLE_MAPS_API_KEY="your-maps-api-key"
VITE_API_URL="/api"
```

### How to Get API Keys

#### Google Maps API
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing
3. Enable these APIs:
   - Maps JavaScript API
   - Geocoding API
   - Directions API
4. Create credentials → API Key
5. Restrict the API key to your domain

#### Google Gemini AI
1. Visit [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Sign in with Google account
3. Create API key
4. Copy the key (starts with AIza...)

#### Gmail OAuth2
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. APIs & Services → Credentials
3. Create OAuth 2.0 Client ID
4. Application type: Web application
5. Authorized redirect URIs: `https://yourdomain.com/api/gmail/callback`
6. Copy Client ID and Client Secret

#### Google Cloud Storage
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Cloud Storage → Buckets → Create
3. Choose bucket name and region
4. Set up service account with Storage Admin role
5. Create JSON key and configure authentication

---

## Database Setup

### Database Schema Overview

The application uses **PostgreSQL 16** with **Drizzle ORM**. Total of 15 tables:

1. `users` - User accounts and authentication
2. `orders` - Order management
3. `offers` - Freight offers from brokers
4. `brokers` - Broker information
5. `bids` - Bidding system for offers
6. `carriers` - Carrier company information
7. `vehicles` - Fleet vehicles with GPS tracking
8. `drivers` - Driver profiles and licensing
9. `events` - System event logging
10. `tracking_orders` - Active shipment tracking
11. `tracking_locations` - GPS location history
12. `gmail_tokens` - Gmail OAuth tokens
13. `dispatch_settings` - Auto-dispatch configuration
14. `driver_onboarding_sessions` - AI driver onboarding
15. `driver_documents` - Driver document storage
16. `vehicle_onboarding_sessions` - AI vehicle onboarding
17. `vehicle_documents` - Vehicle document storage
18. `shipments` - Shipment records

### Migration Steps

#### 1. Create Database
```bash
# Connect to PostgreSQL
psql -U postgres

# Create database
CREATE DATABASE falcon_tms;

# Create user (if needed)
CREATE USER falcon_user WITH PASSWORD 'your_password';
GRANT ALL PRIVILEGES ON DATABASE falcon_tms TO falcon_user;

# Exit psql
\q
```

#### 2. Configure Connection
```bash
# Set DATABASE_URL environment variable
export DATABASE_URL="postgresql://falcon_user:your_password@localhost:5432/falcon_tms"
```

#### 3. Run Database Migrations
```bash
# Install dependencies first
npm install

# Push schema to database (Drizzle ORM)
npm run db:push

# If you encounter errors, use force push
npm run db:push -- --force
```

### Database Configuration Files

**drizzle.config.ts**
```typescript
import { defineConfig } from "drizzle-kit";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL must be set");
}

export default defineConfig({
  out: "./migrations",
  schema: "./shared/schema.ts",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL,
  },
});
```

### Important Database Notes

1. **SSL Mode**: For production, use `?sslmode=require` in connection string
2. **Connection Pooling**: Application uses connection pooling via `@neondatabase/serverless`
3. **Session Store**: Uses `connect-pg-simple` for PostgreSQL session storage
4. **Indexes**: Schema includes performance indexes on frequently queried columns
5. **JSON Fields**: Several tables use `jsonb` for flexible data storage

### Backup Strategy

```bash
# Create backup
pg_dump -U falcon_user -d falcon_tms -F c -b -v -f falcon_tms_backup.dump

# Restore backup
pg_restore -U falcon_user -d falcon_tms -v falcon_tms_backup.dump
```

---

## External Services Configuration

### 1. Google Cloud Platform Setup

#### Create GCP Project
```bash
# Install Google Cloud SDK
curl https://sdk.cloud.google.com | bash
exec -l $SHELL

# Initialize and login
gcloud init
gcloud auth login

# Create new project
gcloud projects create falcon-tms-production --name="Falcon TMS"
gcloud config set project falcon-tms-production
```

#### Enable Required APIs
```bash
# Enable APIs
gcloud services enable \
  maps-backend.googleapis.com \
  geocoding-backend.googleapis.com \
  directions-backend.googleapis.com \
  gmail.googleapis.com \
  storage-api.googleapis.com \
  generativelanguage.googleapis.com
```

#### Create Service Account
```bash
# Create service account
gcloud iam service-accounts create falcon-tms-sa \
  --display-name="Falcon TMS Service Account"

# Grant permissions
gcloud projects add-iam-policy-binding falcon-tms-production \
  --member="serviceAccount:falcon-tms-sa@falcon-tms-production.iam.gserviceaccount.com" \
  --role="roles/storage.admin"

# Create and download key
gcloud iam service-accounts keys create ./gcp-key.json \
  --iam-account=falcon-tms-sa@falcon-tms-production.iam.gserviceaccount.com
```

### 2. Google Cloud Storage Setup

```bash
# Create storage bucket
gsutil mb -p falcon-tms-production -c STANDARD -l us-central1 gs://falcon-tms-storage/

# Set bucket permissions
gsutil iam ch serviceAccount:falcon-tms-sa@falcon-tms-production.iam.gserviceaccount.com:roles/storage.objectAdmin gs://falcon-tms-storage/

# Create required directories
gsutil -m mkdir gs://falcon-tms-storage/public/
gsutil -m mkdir gs://falcon-tms-storage/.private/
gsutil -m mkdir gs://falcon-tms-storage/.private/driver_documents/
gsutil -m mkdir gs://falcon-tms-storage/.private/vehicle_documents/

# Set CORS configuration (for file uploads)
echo '[{"origin":["https://yourdomain.com"],"method":["GET","POST","PUT"],"responseHeader":["Content-Type"],"maxAgeSeconds":3600}]' > cors.json
gsutil cors set cors.json gs://falcon-tms-storage/
```

### 3. Gmail API Setup

#### Configure OAuth Consent Screen
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. APIs & Services → OAuth consent screen
3. Choose External (or Internal if G Workspace)
4. Fill in:
   - App name: "Falcon TMS"
   - User support email: your-email@domain.com
   - Authorized domains: yourdomain.com
   - Developer contact: your-email@domain.com
5. Add scopes:
   - `https://www.googleapis.com/auth/gmail.readonly`
   - `https://www.googleapis.com/auth/gmail.modify`
6. Save and continue

#### Create OAuth2 Credentials
1. APIs & Services → Credentials → Create Credentials
2. OAuth 2.0 Client ID
3. Application type: Web application
4. Authorized JavaScript origins:
   - `https://yourdomain.com`
5. Authorized redirect URIs:
   - `https://yourdomain.com/api/gmail/callback`
6. Copy Client ID and Client Secret to environment variables

### 4. Google Maps API Setup

```bash
# Create API key
gcloud alpha services api-keys create \
  --display-name="Falcon TMS Maps Key" \
  --api-target=service=maps-backend.googleapis.com \
  --api-target=service=geocoding-backend.googleapis.com \
  --api-target=service=directions-backend.googleapis.com
```

**Configure API Key Restrictions:**
1. Go to [API Credentials](https://console.cloud.google.com/apis/credentials)
2. Click on the API key
3. Application restrictions:
   - HTTP referrers
   - Add: `yourdomain.com/*`
4. API restrictions:
   - Restrict key
   - Select APIs:
     - Maps JavaScript API
     - Geocoding API
     - Directions API
5. Save

### 5. Gemini AI API Setup

1. Visit [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Create API key
3. Copy to `GOOGLE_AI_API_KEY` environment variable
4. No additional configuration needed

---

## Build & Deployment

### Build Process

#### 1. Install Dependencies
```bash
npm install
```

#### 2. Build Application
```bash
# Build frontend and backend
npm run build

# This runs:
# - vite build (frontend)
# - esbuild server/index.ts (backend bundle)
```

#### 3. Production Start
```bash
# Start production server
npm start

# Server will run on port specified in PORT env variable (default: 5000)
```

### Deployment Options

#### Option 1: Traditional VPS (Ubuntu/Debian)

```bash
# 1. Update system
sudo apt-get update && sudo apt-get upgrade -y

# 2. Install Node.js 20
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# 3. Install PostgreSQL 16
sudo sh -c 'echo "deb http://apt.postgresql.org/pub/repos/apt $(lsb_release -cs)-pgdg main" > /etc/apt/sources.list.d/pgdg.list'
wget --quiet -O - https://www.postgresql.org/media/keys/ACCC4CF8.asc | sudo apt-key add -
sudo apt-get update
sudo apt-get install -y postgresql-16

# 4. Clone repository
git clone <your-repo-url> /var/www/falcon-tms
cd /var/www/falcon-tms

# 5. Install dependencies
npm ci --only=production

# 6. Set up environment
sudo nano /var/www/falcon-tms/.env
# (paste environment variables)

# 7. Build application
npm run build

# 8. Set up systemd service
sudo nano /etc/systemd/system/falcon-tms.service
```

**falcon-tms.service**
```ini
[Unit]
Description=Falcon TMS Application
After=network.target postgresql.service

[Service]
Type=simple
User=www-data
WorkingDirectory=/var/www/falcon-tms
Environment=NODE_ENV=production
EnvironmentFile=/var/www/falcon-tms/.env
ExecStart=/usr/bin/npm start
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
```

```bash
# 9. Start service
sudo systemctl daemon-reload
sudo systemctl enable falcon-tms
sudo systemctl start falcon-tms

# 10. Set up Nginx reverse proxy
sudo apt-get install -y nginx
sudo nano /etc/nginx/sites-available/falcon-tms
```

**nginx configuration**
```nginx
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;

    location / {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # WebSocket support
    location /ws {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "Upgrade";
        proxy_set_header Host $host;
    }
}
```

```bash
# Enable site and restart nginx
sudo ln -s /etc/nginx/sites-available/falcon-tms /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx

# Set up SSL with Let's Encrypt
sudo apt-get install -y certbot python3-certbot-nginx
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com
```

#### Option 2: Docker Deployment

**Dockerfile**
```dockerfile
FROM node:20-alpine AS builder

WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:20-alpine

RUN apk add --no-cache postgresql16-client

WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/client/dist ./client/dist

EXPOSE 5000

CMD ["npm", "start"]
```

**docker-compose.yml**
```yaml
version: '3.8'

services:
  app:
    build: .
    ports:
      - "5000:5000"
    environment:
      NODE_ENV: production
      DATABASE_URL: postgresql://falcon:password@db:5432/falcon_tms
      SESSION_SECRET: ${SESSION_SECRET}
      GOOGLE_MAPS_API_KEY: ${GOOGLE_MAPS_API_KEY}
      GOOGLE_AI_API_KEY: ${GOOGLE_AI_API_KEY}
      GOOGLE_CLIENT_ID: ${GOOGLE_CLIENT_ID}
      GOOGLE_CLIENT_SECRET: ${GOOGLE_CLIENT_SECRET}
      GOOGLE_REDIRECT_URI: ${GOOGLE_REDIRECT_URI}
      DEFAULT_OBJECT_STORAGE_BUCKET_ID: ${DEFAULT_OBJECT_STORAGE_BUCKET_ID}
      PUBLIC_OBJECT_SEARCH_PATHS: ${PUBLIC_OBJECT_SEARCH_PATHS}
      PRIVATE_OBJECT_DIR: ${PRIVATE_OBJECT_DIR}
    depends_on:
      - db
    restart: unless-stopped

  db:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: falcon
      POSTGRES_PASSWORD: password
      POSTGRES_DB: falcon_tms
    volumes:
      - postgres_data:/var/lib/postgresql/data
    restart: unless-stopped

  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf:ro
      - ./ssl:/etc/nginx/ssl:ro
    depends_on:
      - app
    restart: unless-stopped

volumes:
  postgres_data:
```

```bash
# Build and run
docker-compose up -d

# View logs
docker-compose logs -f app

# Stop
docker-compose down
```

#### Option 3: Heroku Deployment

```bash
# Install Heroku CLI
curl https://cli-assets.heroku.com/install.sh | sh

# Login
heroku login

# Create app
heroku create falcon-tms-production

# Add PostgreSQL addon
heroku addons:create heroku-postgresql:essential-0

# Set environment variables
heroku config:set \
  NODE_ENV=production \
  SESSION_SECRET="your-secret" \
  GOOGLE_MAPS_API_KEY="your-key" \
  GOOGLE_AI_API_KEY="your-key" \
  GOOGLE_CLIENT_ID="your-id" \
  GOOGLE_CLIENT_SECRET="your-secret" \
  GOOGLE_REDIRECT_URI="https://falcon-tms-production.herokuapp.com/api/gmail/callback" \
  DEFAULT_OBJECT_STORAGE_BUCKET_ID="your-bucket" \
  PUBLIC_OBJECT_SEARCH_PATHS="public,assets" \
  PRIVATE_OBJECT_DIR=".private"

# Deploy
git push heroku main

# Run database migrations
heroku run npm run db:push

# Open app
heroku open
```

**Procfile**
```
web: npm start
release: npm run db:push
```

---

## Troubleshooting

### Common Issues & Solutions

#### 1. Database Connection Errors

**Error**: `Error: connect ECONNREFUSED`
```bash
# Check if PostgreSQL is running
sudo systemctl status postgresql

# Start PostgreSQL
sudo systemctl start postgresql

# Verify DATABASE_URL format
echo $DATABASE_URL
# Should be: postgresql://user:password@host:port/database
```

**Error**: `password authentication failed`
```bash
# Reset PostgreSQL password
sudo -u postgres psql
ALTER USER falcon_user WITH PASSWORD 'new_password';
\q

# Update DATABASE_URL with new password
```

#### 2. Google API Errors

**Error**: `API key not valid`
```bash
# Verify API key is set
echo $GOOGLE_MAPS_API_KEY

# Check API key restrictions in Google Cloud Console
# Ensure your domain is whitelisted
```

**Error**: `This API project is not authorized to use this API`
```bash
# Enable required APIs
gcloud services enable maps-backend.googleapis.com
gcloud services enable geocoding-backend.googleapis.com
gcloud services enable directions-backend.googleapis.com
```

#### 3. Build Errors

**Error**: `Cannot find module`
```bash
# Clear node_modules and reinstall
rm -rf node_modules package-lock.json
npm install

# Clear build cache
rm -rf dist client/dist
npm run build
```

**Error**: `FATAL ERROR: Ineffective mark-compacts near heap limit`
```bash
# Increase Node.js memory limit
export NODE_OPTIONS="--max-old-space-size=4096"
npm run build
```

#### 4. Session Issues

**Error**: `Session store disconnected`
```bash
# Check PostgreSQL connection
psql $DATABASE_URL -c "SELECT 1;"

# Verify session table exists
psql $DATABASE_URL -c "\dt session"

# If missing, restart app to create table
```

#### 5. File Upload Errors

**Error**: `Access denied to bucket`
```bash
# Verify service account permissions
gcloud projects get-iam-policy falcon-tms-production

# Grant storage admin role
gcloud projects add-iam-policy-binding falcon-tms-production \
  --member="serviceAccount:falcon-tms-sa@falcon-tms-production.iam.gserviceaccount.com" \
  --role="roles/storage.admin"

# Verify GOOGLE_APPLICATION_CREDENTIALS environment variable
echo $GOOGLE_APPLICATION_CREDENTIALS
```

#### 6. WebSocket Connection Failures

**Error**: `WebSocket connection failed`
```nginx
# Add to nginx configuration
location /ws {
    proxy_pass http://localhost:5000;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "Upgrade";
    proxy_set_header Host $host;
    proxy_read_timeout 86400;
}
```

#### 7. Memory Leaks

```bash
# Monitor memory usage
pm2 monit

# Restart with memory limit
pm2 start npm --name falcon-tms -- start --max-memory-restart 1G

# Enable heap snapshots for debugging
node --expose-gc --inspect dist/index.js
```

#### 8. Performance Issues

```bash
# Enable query logging in PostgreSQL
# Edit /etc/postgresql/16/main/postgresql.conf
log_statement = 'all'
log_duration = on

# Restart PostgreSQL
sudo systemctl restart postgresql

# Monitor slow queries
tail -f /var/log/postgresql/postgresql-16-main.log
```

#### 9. SSL Certificate Issues

```bash
# Renew Let's Encrypt certificate
sudo certbot renew

# Test renewal
sudo certbot renew --dry-run

# Auto-renew setup
sudo crontab -e
# Add: 0 0 * * * certbot renew --quiet
```

#### 10. Environment Variable Not Loading

```bash
# Verify .env file exists
ls -la .env

# Check file permissions
chmod 600 .env

# Test environment loading
node -e "require('dotenv').config(); console.log(process.env.DATABASE_URL)"
```

### Debug Mode

Enable debug logging:
```bash
# Set debug environment
export DEBUG=*
export NODE_ENV=development

# Run with verbose logging
npm run dev
```

### Health Check Endpoints

The application provides health check endpoints:

```bash
# Check server health
curl http://localhost:5000/health

# Check database connection
curl http://localhost:5000/api/health/db

# Check external services
curl http://localhost:5000/api/health/services
```

### Getting Help

1. **Check Logs**: Always start with application logs
   ```bash
   # SystemD logs
   sudo journalctl -u falcon-tms -f
   
   # Docker logs
   docker-compose logs -f app
   
   # PM2 logs
   pm2 logs falcon-tms
   ```

2. **Database Queries**: Verify data integrity
   ```bash
   psql $DATABASE_URL
   SELECT COUNT(*) FROM offers;
   SELECT COUNT(*) FROM vehicles;
   ```

3. **Network Connectivity**: Test external services
   ```bash
   # Test Google Maps API
   curl "https://maps.googleapis.com/maps/api/geocode/json?address=Chicago,IL&key=$GOOGLE_MAPS_API_KEY"
   
   # Test database connection
   pg_isready -d $DATABASE_URL
   ```

---

## Migration Checklist

- [ ] Node.js 20.x installed
- [ ] PostgreSQL 16.x installed and running
- [ ] All environment variables configured
- [ ] Database created and migrated
- [ ] Google Cloud project created
- [ ] All Google APIs enabled
- [ ] API keys created and restricted
- [ ] OAuth2 credentials configured
- [ ] Cloud Storage bucket created
- [ ] Service account configured
- [ ] Dependencies installed (`npm install`)
- [ ] Application built (`npm run build`)
- [ ] Database schema pushed (`npm run db:push`)
- [ ] Application started successfully
- [ ] Health checks passing
- [ ] Nginx/reverse proxy configured
- [ ] SSL certificate installed
- [ ] Domain DNS configured
- [ ] Firewall rules configured
- [ ] Backup strategy implemented
- [ ] Monitoring set up
- [ ] Log rotation configured

---

## Additional Resources

- [Node.js Documentation](https://nodejs.org/docs/)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)
- [Drizzle ORM Documentation](https://orm.drizzle.team/)
- [Google Cloud Documentation](https://cloud.google.com/docs)
- [Express.js Documentation](https://expressjs.com/)
- [React Documentation](https://react.dev/)
- [Vite Documentation](https://vitejs.dev/)

---

**Last Updated**: November 3, 2025
**Version**: 1.0.0
**Maintainer**: Falcon AI TMS Team
