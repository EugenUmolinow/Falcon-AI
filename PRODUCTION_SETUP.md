# Production Setup Guide - Falcon AI TMS

## 🚀 Deploying to Production

### 1. Set Required Environment Variables

Before deploying, configure these **deployment secrets** in your Replit deployment settings:

#### **Essential Secrets:**
```
SESSION_SECRET=<generate-strong-random-string>
DATABASE_URL=<provided-by-replit>
ADMIN_EMAIL=admin@your-domain.com
ADMIN_PASSWORD=<strong-admin-password>
ADMIN_USERNAME=admin
```

#### **Optional (for features):**
```
GOOGLE_AI_API_KEY=<your-gemini-api-key>
GOOGLE_MAPS_API_KEY=<your-maps-api-key>
GOOGLE_CLIENT_ID=<gmail-oauth-client-id>
GOOGLE_CLIENT_SECRET=<gmail-oauth-client-secret>
```

---

### 2. Deploy Your Application

1. Click **Deploy** button in Replit
2. Wait for deployment to complete
3. Your app will be available at: `https://your-app.replit.app`

---

### 3. Initialize Production Database

After first deployment, the database structure is created but **empty**. You need to seed essential data:

#### **🚀 Quick Method: Auto-Init Endpoint (Recommended)**

**One command to initialize everything!**

1. Open your browser
2. Navigate to:
   ```
   https://your-app.replit.app/api/admin/init-production
   ```
   
3. You'll see a success message with:
   - Organization #1 created ✅
   - Admin user created ✅
   - Login instructions

**What this does:**
- Creates Default Organization (ID=1, name: "Falcon TMS")
- Creates Admin User from your `ADMIN_EMAIL` and `ADMIN_PASSWORD` env vars
- Automatically becomes unavailable after first successful run (security)
- Safe to retry if it fails (idempotent)

**Security Note:** This endpoint ONLY works when database is empty. After initialization, it returns 403 Forbidden.

---

#### **Alternative: Manual Database Setup**

**If auto-init fails or you prefer manual control:**

1. Open Replit **Database Pane**
2. If you don't see "Production Database" option:
   - Production DB is created automatically on first deployment
   - Try refreshing the page or re-deploying

3. Switch to **Production Database**
4. Insert records manually:

**Organizations table:**
```sql
INSERT INTO organizations (name, email_address, is_active)
VALUES ('Falcon TMS', 'admin@falcon-tms.com', true);
```

**Users table:**
```sql
INSERT INTO users (organization_id, username, email, password, role, license_type)
VALUES (
  1,
  'admin',
  'admin@falcon-tms.com',
  '<bcrypt-hashed-password>',
  'admin',
  'full'
);
```

**Note:** For password hash, use [bcrypt generator](https://bcrypt-generator.com/) with 10 rounds

---

### 4. Verify Production Setup

1. **Login Test:**
   - Go to `https://your-app.replit.app`
   - Login with admin credentials
   - Should redirect to dashboard

2. **Check Admin Panel:**
   ```bash
   curl https://your-app.replit.app/api/admin/health \
     -H "Cookie: <session-cookie>"
   ```

3. **Verify Gmail Integration (if configured):**
   - Settings → Organizations → Connect Gmail
   - Test email monitoring

---

## 🔧 Troubleshooting

### Problem: 400 Bad Request on Login

**Causes:**
- CORS blocked (different domains)
- Session cookies not working
- Database not accessible

**Solutions:**
1. Check deployment logs for errors
2. Verify `DATABASE_URL` is set correctly
3. Ensure `SESSION_SECRET` is configured
4. Check that production domain is whitelisted in CORS settings

### Problem: No Data in Production

**Cause:** Database structure created but empty

**Solution:** Follow "Initialize Production Database" steps above

### Problem: Gmail Integration Not Working

**Causes:**
- Missing `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET`
- OAuth redirect URI not configured

**Solution:**
1. Set Google OAuth secrets in deployment
2. Add authorized redirect URI: `https://your-app.replit.app/api/gmail/callback`

---

## 🔐 Security Checklist

- ✅ Strong `SESSION_SECRET` (32+ random characters)
- ✅ Strong `ADMIN_PASSWORD` (12+ characters, mixed case, numbers, symbols)
- ✅ All sensitive env vars in deployment secrets (not hardcoded)
- ✅ HTTPS enabled (automatic on Replit)
- ✅ Session cookies: `secure: true`, `httpOnly: true`, `sameSite: none`
- ✅ Admin routes protected by authentication + role check
- ✅ Production database isolated from development

---

## 📊 Production Database Management

### Point-in-Time Restore

Replit provides automatic backups with configurable retention:

1. Database Pane → Production → Settings
2. Enable **History Retention** (choose period)
3. To restore: Settings → Restore → Enter timestamp

### Manual Backup

Use the backup script:
```bash
npm run backup
```

Backups saved to `./backups/` directory.

### Restore from Backup

```bash
npm run backup:restore
```

---

## 📈 Monitoring

### Application Logs

View real-time logs in Replit deployment console:
- Login attempts
- Email monitoring
- Bid processing
- Errors and warnings

### Database Health

Check via admin endpoint:
```bash
curl https://your-app.replit.app/api/admin/health
```

---

## 🆘 Support

If you encounter issues:

1. Check deployment logs
2. Verify all environment variables
3. Review security settings
4. Contact Replit support for platform issues

---

**Last Updated:** November 2025  
**Version:** 1.0
