# FalconProject Deployment Script (Windows)
# Usage: .\scripts\deploy.ps1

$ErrorActionPreference = "Stop"
$SSH_KEY = "$env:USERPROFILE\.ssh\falcon_server_key"
$SSH_HOST = "root@83.217.222.217"
$REMOTE_PATH = "/root/falcon"

Write-Host "==> Step 1: Building project..." -ForegroundColor Cyan
Set-Location $PSScriptRoot\..

# Build using node directly (avoids PATH issues)
if (-not (Test-Path "node_modules\vite")) {
    Write-Host "Installing dependencies..." -ForegroundColor Yellow
    npm ci
}
npm run build
if ($LASTEXITCODE -ne 0) { exit 1 }

Write-Host "==> Step 2: Uploading to server..." -ForegroundColor Cyan
ssh -i $SSH_KEY -o ConnectTimeout=30 $SSH_HOST "mkdir -p $REMOTE_PATH"
scp -i $SSH_KEY -o ConnectTimeout=60 -r dist package.json package-lock.json "${SSH_HOST}:${REMOTE_PATH}/"
if (Test-Path "shared") { scp -i $SSH_KEY -o ConnectTimeout=30 -r shared "${SSH_HOST}:${REMOTE_PATH}/" }
if (Test-Path "ca.crt") { scp -i $SSH_KEY -o ConnectTimeout=30 ca.crt "${SSH_HOST}:${REMOTE_PATH}/" }
if (Test-Path ".env") { scp -i $SSH_KEY -o ConnectTimeout=30 .env "${SSH_HOST}:${REMOTE_PATH}/" }
if (Test-Path "migrations") { scp -i $SSH_KEY -o ConnectTimeout=30 -r migrations "${SSH_HOST}:${REMOTE_PATH}/" }
if (Test-Path "drizzle.config.ts") { scp -i $SSH_KEY -o ConnectTimeout=30 drizzle.config.ts "${SSH_HOST}:${REMOTE_PATH}/" }

Write-Host "==> Step 3: Setting up on server..." -ForegroundColor Cyan
$remoteScript = @"
command -v node >/dev/null || (curl -fsSL https://deb.nodesource.com/setup_20.x | bash - && apt-get install -y nodejs)
command -v pm2 >/dev/null || npm install -g pm2
cd $REMOTE_PATH
[ -f .env ] || { echo 'NODE_ENV=production'; echo 'PORT=5000'; echo "SESSION_SECRET=$(openssl rand -hex 16)"; echo '# DATABASE_URL=postgresql://user:pass@host:5432/db?sslmode=verify-full'; echo 'PGSSLROOTCERT=./ca.crt'; } > .env
grep -q 'PGSSLROOTCERT' .env || echo 'PGSSLROOTCERT=./ca.crt' >> .env
npm ci --omit=dev
if grep -q '^DATABASE_URL=.\+@' .env 2>/dev/null; then
  pm2 restart falcon 2>/dev/null || pm2 start dist/index.js --name falcon
  pm2 save
  echo 'App started!'
else
  echo 'Add DATABASE_URL to .env then run: pm2 start dist/index.js --name falcon'
fi
echo 'Deployment complete!'
"@

$remoteScript | ssh -i $SSH_KEY -o ConnectTimeout=120 $SSH_HOST "bash -s"

Write-Host "==> Done!" -ForegroundColor Green
