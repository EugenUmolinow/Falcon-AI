#!/bin/bash
# Deploy FalconProject to server
# Usage: ./scripts/deploy-to-server.sh
# Set env: DEPLOY_HOST, DEPLOY_USER, DEPLOY_KEY, DEPLOY_PATH

set -e

HOST="${DEPLOY_HOST:-root@83.217.222.217}"
KEY="${DEPLOY_KEY:-$HOME/.ssh/falcon_server_key}"
REMOTE_PATH="${DEPLOY_PATH:-/root/falcon}"

echo "==> Building..."
npm run build

echo "==> Deploying to $HOST:$REMOTE_PATH"
ssh -i "$KEY" "$HOST" "mkdir -p $REMOTE_PATH"

# Upload build artifacts (dist contains Vite output in dist/public)
scp -i "$KEY" -r dist "$HOST:$REMOTE_PATH/"
scp -i "$KEY" package.json package-lock.json "$HOST:$REMOTE_PATH/"

echo "==> Installing deps and restarting on server..."
ssh -i "$KEY" "$HOST" "cd $REMOTE_PATH && npm ci --omit=dev && pm2 restart falcon || pm2 start dist/index.js --name falcon"

echo "==> Done!"
