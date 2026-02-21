#!/bin/bash
# First-time server setup - run ON the server after SSH
# Usage: ssh root@83.217.222.217 'bash -s' < scripts/server-first-setup.sh

set -e

APP_DIR="/root/falcon"

echo "==> Installing Node.js 20..."
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt-get install -y nodejs

echo "==> Installing PM2..."
npm install -g pm2

echo "==> Creating app directory..."
mkdir -p "$APP_DIR"
echo "Copy your project files here, create .env, then:"
echo "  cd $APP_DIR && npm ci && npm run build && npm run db:push && pm2 start dist/index.js --name falcon"
