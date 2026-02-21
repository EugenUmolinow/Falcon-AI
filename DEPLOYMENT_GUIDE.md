# 🚀 Falcon TMS - Deployment Guide

## Required Environment Variables

Before deploying to production, you **MUST** set the following environment variables in your deployment secrets. The application will **refuse to start** if these are missing in production mode.

### Critical Secrets (Required)

#### 1. SESSION_SECRET
**Purpose:** Used to sign and encrypt session cookies. Critical for authentication security.

**How to set:**
- Generate a secure random string (32+ characters)
- In Replit: Go to **Secrets** tab → Add secret
- Key: `SESSION_SECRET`
- Value: Your generated secure string

**Example generation:**
```bash
# Generate with openssl
openssl rand -hex 32

# Or with Node.js
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

**Security Note:** Never commit this value to git or share publicly.

---

#### 2. DATABASE_URL
**Purpose:** PostgreSQL connection string for production database (session storage, application data).

**Format:**
```
postgresql://username:password@host:port/database
```

**How to set:**
- In Replit: Database is automatically provisioned
- The `DATABASE_URL` should be automatically available
- If not, check your database connection settings

**Example:**
```
postgresql://user:pass@db.example.com:5432/falcon_tms
```

---

### Optional Secrets (Already Configured)

These secrets are already configured in your Replit deployment but listed here for reference:

- `GOOGLE_AI_API_KEY` - For Gemini AI features
- `GOOGLE_CLIENT_ID` - For Gmail OAuth integration
- `GOOGLE_CLIENT_SECRET` - For Gmail OAuth integration
- `PRIVATE_OBJECT_DIR` - For object storage (drivers documents)
- `PUBLIC_OBJECT_SEARCH_PATHS` - For object storage public assets
- `DEFAULT_OBJECT_STORAGE_BUCKET_ID` - Default storage bucket

---

## Deployment Checklist

### Pre-Deployment
- [ ] Verify `SESSION_SECRET` is set in deployment secrets
- [ ] Verify `DATABASE_URL` is set and points to production database
- [ ] Confirm all Google API credentials are valid
- [ ] Test application locally with `NODE_ENV=production`

### Deployment Process
1. **Push code** to deployment branch
2. **Wait for build** to complete (npm install, vite build)
3. **Verify startup** - Check logs for:
   ```
   serving on port 5000
   ✓ Email monitoring started
   Event simulator started (development only)
   ```

### Post-Deployment
- [ ] Verify application is accessible via deployment URL
- [ ] Test login functionality (sessions working)
- [ ] Check database connectivity
- [ ] Monitor logs for errors
- [ ] Test mobile driver API endpoints

---

## Troubleshooting

### Error: "FATAL: SESSION_SECRET must be set in production environment"
**Solution:** Add `SESSION_SECRET` to deployment secrets with a secure random value.

### Error: "FATAL: DATABASE_URL must be set in production environment"
**Solution:** 
1. Check if PostgreSQL database is provisioned
2. Verify `DATABASE_URL` secret is set
3. Confirm database connection string is correct

### Application starts but crashes on first request
**Possible causes:**
- Database connection pool failed to initialize
- Missing database tables (run migrations)
- Object storage credentials invalid

**Solution:**
1. Check logs for specific error
2. Verify all database tables exist
3. Confirm object storage bucket is accessible

### Background processes not starting
**Symptoms:** No "Email monitoring started" or "Event simulator started" messages

**Solution:**
- These processes have 5-second delay on startup
- Check full logs after 10 seconds
- Email monitoring requires valid Gmail OAuth credentials

---

## Environment Modes

### Development (`NODE_ENV=development`)
- Uses in-memory session store (MemoryStore)
- Allows missing `SESSION_SECRET` with warning
- Starts event simulator for demo data
- Verbose logging enabled

### Production (`NODE_ENV=production`)
- Requires `SESSION_SECRET` (fail-fast)
- Requires `DATABASE_URL` (fail-fast)
- Uses PostgreSQL session store (PgStore)
- Event simulator disabled
- Optimized error handling

---

## Production Readiness Validation

Run this checklist before deploying:

```bash
# 1. Test with production environment variables
export NODE_ENV=production
export SESSION_SECRET="your-32-char-random-string"
export DATABASE_URL="postgresql://..."

# 2. Start server
npm run dev

# 3. Verify startup logs show:
#    - "serving on port 5000"
#    - "✓ Email monitoring started"
#    - No error messages

# 4. Test endpoints
curl http://localhost:5000/api/auth/me
# Should return 401 (authentication required)

# 5. Test mobile driver API
curl -X POST http://localhost:5000/api/v1/auth/driver/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"test"}'
```

---

## Monitoring & Logs

### Key Log Messages

**Successful Startup:**
```
serving on port 5000
✓ Email monitoring started
WebSocket server initialized on /ws
```

**Configuration Errors:**
```
FATAL: SESSION_SECRET must be set in production environment
FATAL: DATABASE_URL must be set in production environment
```

**Runtime Errors:**
```
Server error: [error details]
Fatal error during server initialization: [error details]
```

### Log Locations
- **Replit Console:** Real-time logs in deployment view
- **Application Logs:** stdout/stderr captured by Replit

---

## Security Best Practices

1. **Secrets Management:**
   - Never commit secrets to git
   - Use Replit Secrets tab for all sensitive values
   - Rotate `SESSION_SECRET` periodically

2. **Database:**
   - Use connection pooling (already configured)
   - Enable SSL for database connections in production
   - Regular backups of production database

3. **CORS:**
   - Currently configured for `https://falcon-drive.replit.app`
   - Update if deploying additional mobile apps

4. **Sessions:**
   - 7-day session expiry (configurable in code)
   - HttpOnly cookies prevent XSS attacks
   - Secure flag enabled in production

---

## Support

For deployment issues:
1. Check this guide's troubleshooting section
2. Review application logs for error messages
3. Verify all required secrets are set
4. Confirm database connectivity

**Last Updated:** October 31, 2025  
**Version:** 1.0
