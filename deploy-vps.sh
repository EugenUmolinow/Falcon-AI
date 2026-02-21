#!/bin/bash

# =================================================================
# Falcon AI TMS - VPS Deployment Script
# =================================================================
# This script automates deployment on Ubuntu/Debian VPS
# Usage: sudo ./deploy-vps.sh

set -e

echo "🚀 Falcon AI TMS - VPS Deployment"
echo "=================================="

# Check if running as root
if [ "$EUID" -ne 0 ]; then 
    echo "❌ Please run as root (use sudo)"
    exit 1
fi

# Update system
echo "📦 Updating system packages..."
apt-get update
apt-get upgrade -y

# Install Node.js 20
echo "📦 Installing Node.js 20..."
if ! command -v node &> /dev/null; then
    curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
    apt-get install -y nodejs
fi

echo "✅ Node.js version: $(node --version)"
echo "✅ npm version: $(npm --version)"

# Install PostgreSQL 16
echo "📦 Installing PostgreSQL 16..."
if ! command -v psql &> /dev/null; then
    sh -c 'echo "deb http://apt.postgresql.org/pub/repos/apt $(lsb_release -cs)-pgdg main" > /etc/apt/sources.list.d/pgdg.list'
    wget --quiet -O - https://www.postgresql.org/media/keys/ACCC4CF8.asc | apt-key add -
    apt-get update
    apt-get install -y postgresql-16
fi

echo "✅ PostgreSQL installed"

# Install additional dependencies
echo "📦 Installing additional dependencies..."
apt-get install -y jq build-essential python3 nginx certbot python3-certbot-nginx git

# Create application directory
APP_DIR="/var/www/falcon-tms"
echo "📁 Creating application directory: $APP_DIR"
mkdir -p $APP_DIR

# Check if .env file exists in current directory
if [ ! -f .env ]; then
    echo "❌ Error: .env file not found in current directory!"
    echo "📝 Please create .env file with your configuration"
    exit 1
fi

# Copy files to application directory
echo "📋 Copying application files..."
cp -r . $APP_DIR/
cp .env $APP_DIR/.env

# Install dependencies
echo "📦 Installing npm dependencies..."
cd $APP_DIR
npm ci --only=production

# Build application
echo "🔨 Building application..."
npm run build

# Create database
echo "📊 Setting up database..."
sudo -u postgres psql -c "CREATE DATABASE falcon_tms;" 2>/dev/null || echo "Database already exists"
sudo -u postgres psql -c "CREATE USER falcon_user WITH PASSWORD 'change_this_password';" 2>/dev/null || echo "User already exists"
sudo -u postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE falcon_tms TO falcon_user;"

# Run database migrations
echo "📊 Running database migrations..."
npm run db:push

# Create systemd service
echo "⚙️ Creating systemd service..."
cat > /etc/systemd/system/falcon-tms.service <<EOF
[Unit]
Description=Falcon TMS Application
After=network.target postgresql.service

[Service]
Type=simple
User=www-data
WorkingDirectory=$APP_DIR
Environment=NODE_ENV=production
EnvironmentFile=$APP_DIR/.env
ExecStart=/usr/bin/npm start
Restart=always
RestartSec=10
StandardOutput=journal
StandardError=journal

[Install]
WantedBy=multi-user.target
EOF

# Set permissions
echo "🔒 Setting permissions..."
chown -R www-data:www-data $APP_DIR
chmod 600 $APP_DIR/.env

# Reload systemd
echo "🔄 Reloading systemd..."
systemctl daemon-reload

# Start service
echo "▶️ Starting Falcon TMS service..."
systemctl enable falcon-tms
systemctl start falcon-tms

# Wait for service to start
sleep 5

# Check service status
if systemctl is-active --quiet falcon-tms; then
    echo "✅ Falcon TMS service is running"
else
    echo "❌ Falcon TMS service failed to start"
    echo "📋 Checking logs..."
    journalctl -u falcon-tms -n 50
    exit 1
fi

# Configure Nginx
echo "🌐 Configuring Nginx..."
read -p "Enter your domain name (e.g., example.com): " DOMAIN_NAME

cat > /etc/nginx/sites-available/falcon-tms <<EOF
server {
    listen 80;
    server_name $DOMAIN_NAME www.$DOMAIN_NAME;

    location / {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_cache_bypass \$http_upgrade;
    }

    location /ws {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection "Upgrade";
        proxy_set_header Host \$host;
        proxy_read_timeout 86400;
    }
}
EOF

# Enable site
ln -sf /etc/nginx/sites-available/falcon-tms /etc/nginx/sites-enabled/
nginx -t
systemctl restart nginx

echo ""
echo "✅ Deployment complete!"
echo ""
echo "📊 Service status: systemctl status falcon-tms"
echo "📋 View logs: journalctl -u falcon-tms -f"
echo "🔄 Restart: systemctl restart falcon-tms"
echo "🛑 Stop: systemctl stop falcon-tms"
echo ""
echo "🌐 Your application should be accessible at: http://$DOMAIN_NAME"
echo ""
echo "🔒 To enable HTTPS with Let's Encrypt, run:"
echo "   sudo certbot --nginx -d $DOMAIN_NAME -d www.$DOMAIN_NAME"
echo ""
echo "⚠️ IMPORTANT: Update the following in your .env file:"
echo "   1. Change DATABASE password in DATABASE_URL"
echo "   2. Update SESSION_SECRET with a secure random string"
echo "   3. Update GOOGLE_REDIRECT_URI to https://$DOMAIN_NAME/api/gmail/callback"
echo ""
