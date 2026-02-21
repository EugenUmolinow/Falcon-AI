#!/bin/bash
# Run ON server (first time): ssh root@83.217.222.217 'bash -s' < scripts/remote-setup.sh

set -e
APP_DIR="/root/falcon"

echo "==> Installing Node.js 20..."
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt-get install -y nodejs

echo "==> Installing PM2..."
npm install -g pm2

echo "==> Installing unzip..."
apt-get install -y unzip

echo "==> Creating app directory..."
mkdir -p "$APP_DIR"

echo "==> Creating .env template..."
SESSION_SECRET=$(openssl rand -hex 16)
cat > "$APP_DIR/.env" << ENVFILE
NODE_ENV=production
PORT=5000
SESSION_SECRET=$SESSION_SECRET
# Add your DB connection string when ready:
# DATABASE_URL="postgresql://user:pass@host:5432/dbname?sslmode=require"
ENVFILE

echo "Done! Next steps:"
echo "1. Run deploy.ps1 from your PC"
echo "2. Add DATABASE_URL to $APP_DIR/.env"
echo "3. Run: cd $APP_DIR && npm run db:push && pm2 start dist/index.js --name falcon"
