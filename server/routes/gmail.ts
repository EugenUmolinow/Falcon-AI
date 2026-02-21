import { Router } from 'express';
import { getUnreadEmails } from '../services/gmail-service';
import { parseEmailToOffer } from '../services/email-to-offer-parser';
import { db } from '../db';
import { offers, gmailTokens, users, dispatchSettings } from '../../shared/schema';
import { broadcastEvent } from '../websocket-utils';
import { getAuthUrl, handleOAuthCallback, isGmailConnected, checkGmailConnectionStatus, getPoolStatus, markPoolTokenInvalid } from '../services/gmail-client';
import { eq, and } from 'drizzle-orm';

const router = Router();

// OAuth2 Authorization flow
// Optional query param: ?organizationId=X to connect Gmail for specific organization
// Optional query param: ?addToPool=true to automatically add the token to rotation pool
router.get('/auth', async (req: any, res) => {
  try {
    console.log('[Gmail Auth] Generating authorization URL...');
    const organizationId = req.query.organizationId ? parseInt(req.query.organizationId) : null;
    const addToPool = req.query.addToPool === 'true';
    const userId = req.session?.userId || 1;
    
    // Generate dynamic redirect URI based on current host
    const protocol = req.secure || req.get('x-forwarded-proto') === 'https' ? 'https' : 'http';
    const host = req.get('host');
    const redirectUri = `${protocol}://${host}/api/gmail/callback`;
    
    console.log('[Gmail Auth] Dynamic redirect URI:', redirectUri);
    console.log('[Gmail Auth] Request host:', host);
    console.log('[Gmail Auth] Request protocol:', protocol);
    console.log('[Gmail Auth] Add to pool:', addToPool);
    
    // Store organizationId, userId, addToPool, and redirectUri in session for callback
    req.session.gmailOAuthOrgId = organizationId;
    req.session.gmailOAuthUserId = userId;
    req.session.gmailOAuthRedirectUri = redirectUri;
    req.session.gmailOAuthAddToPool = addToPool;
    
    const authUrl = getAuthUrl(redirectUri);
    console.log('[Gmail Auth] Redirecting to Google OAuth for org:', organizationId || 'shared');
    res.redirect(authUrl);
  } catch (error) {
    console.error('[Gmail OAuth] Error generating auth URL:', error);
    res.status(500).json({
      error: 'Failed to generate authorization URL',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// OAuth2 callback handler
router.get('/callback', async (req: any, res) => {
  try {
    console.log('[Gmail Callback] Received callback from Google');
    console.log('[Gmail Callback] Query params:', Object.keys(req.query));
    
    const code = req.query.code as string;
    const error = req.query.error as string;
    
    if (error) {
      console.error('[Gmail Callback] Google returned error:', error);
      return res.status(400).send(`Google OAuth error: ${error}`);
    }
    
    if (!code) {
      console.error('[Gmail Callback] No authorization code provided');
      return res.status(400).send('Authorization code not provided');
    }
    
    console.log('[Gmail Callback] Authorization code received (length:', code.length, ')');
    console.log('[Gmail Callback] Session data:', {
      gmailOAuthUserId: req.session?.gmailOAuthUserId,
      sessionUserId: req.session?.userId,
      gmailOAuthOrgId: req.session?.gmailOAuthOrgId,
    });
    const userId = req.session?.gmailOAuthUserId || req.session?.userId || 1;
    const organizationId = req.session?.gmailOAuthOrgId || null;
    const redirectUri = req.session?.gmailOAuthRedirectUri;
    const addToPool = req.session?.gmailOAuthAddToPool || false;
    console.log('[Gmail Callback] FINAL userId:', userId, '(from gmailOAuthUserId:', req.session?.gmailOAuthUserId, 'sessionUserId:', req.session?.userId, ')');
    console.log('[Gmail Callback] Processing for userId:', userId, 'organizationId:', organizationId, 'addToPool:', addToPool);
    console.log('[Gmail Callback] Using redirect URI:', redirectUri);
    
    // Pass addToPool to handleOAuthCallback - it will handle pool token setup internally
    await handleOAuthCallback(code, userId, organizationId, redirectUri, addToPool);
    
    // Clear session values
    delete req.session.gmailOAuthOrgId;
    delete req.session.gmailOAuthUserId;
    delete req.session.gmailOAuthRedirectUri;
    delete req.session.gmailOAuthAddToPool;
    
    res.send(`
      <html>
        <head>
          <title>Gmail Connected</title>
          <style>
            body { font-family: Arial; text-align: center; padding: 50px; }
            h1 { color: #4CAF50; }
            p { font-size: 18px; }
          </style>
        </head>
        <body>
          <h1>✅ Gmail Connected Successfully!</h1>
          <p>Your Gmail account has been authorized.</p>
          <p>The system will now automatically monitor incoming freight offers.</p>
          <p><a href="/offers">Go to Load Board</a></p>
          <script>
            setTimeout(() => {
              window.close();
              window.location.href = '/offers';
            }, 3000);
          </script>
        </body>
      </html>
    `);
  } catch (error) {
    console.error('[Gmail OAuth] Callback error:', error);
    res.status(500).send(`
      <html>
        <head>
          <title>Gmail Connection Error</title>
          <style>
            body { font-family: Arial; text-align: center; padding: 50px; }
            h1 { color: #f44336; }
            p { font-size: 16px; }
          </style>
        </head>
        <body>
          <h1>❌ Gmail Connection Failed</h1>
          <p>${error instanceof Error ? error.message : 'Unknown error'}</p>
          <p><a href="/api/gmail/auth">Try Again</a></p>
        </body>
      </html>
    `);
  }
});

// Check connection status
// Optional query param: ?organizationId=X to check status for specific organization
router.get('/connection-status', async (req: any, res) => {
  try {
    const organizationId = req.query.organizationId ? parseInt(req.query.organizationId) : null;
    const connectionResult = await checkGmailConnectionStatus(organizationId);
    
    let message = '';
    switch (connectionResult.status) {
      case 'connected':
        message = 'Gmail is connected and ready';
        break;
      case 'expired':
        message = 'Gmail token has expired. Please re-authorize access.';
        break;
      case 'not_connected':
        message = 'Gmail not connected. Please authorize access.';
        break;
    }
    
    res.json({
      connected: connectionResult.status === 'connected',
      status: connectionResult.status,
      hasToken: connectionResult.hasToken,
      isValid: connectionResult.isValid,
      email: connectionResult.email || null,
      emails: connectionResult.emails || [],
      tokenCount: connectionResult.tokenCount || 0,
      organizationId: organizationId || null,
      message,
      authUrl: `/api/gmail/auth${organizationId ? `?organizationId=${organizationId}` : ''}`
    });
  } catch (error) {
    console.error('[Gmail] Connection status error:', error);
    res.status(500).json({
      error: 'Failed to check Gmail connection status',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Delete a Gmail token
router.delete('/tokens/:id', async (req: any, res) => {
  try {
    const tokenId = parseInt(req.params.id);
    const organizationId = req.session?.organizationId;
    
    const token = await db.query.gmailTokens.findFirst({
      where: eq(gmailTokens.id, tokenId)
    });
    
    if (!token) {
      return res.status(404).json({ error: 'Token not found' });
    }
    
    if (token.organizationId !== organizationId) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    await db.delete(gmailTokens).where(eq(gmailTokens.id, tokenId));
    
    res.json({ success: true, message: 'Gmail token deleted' });
  } catch (error) {
    console.error('[Gmail] Error deleting token:', error);
    res.status(500).json({
      error: 'Failed to delete Gmail token',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

router.post('/check-emails', async (req: any, res) => {
  try {
    console.log('[Gmail API] Checking for new emails...');
    
    const organizationId = req.body.organizationId || req.session?.organizationId || null;
    const emails = await getUnreadEmails(organizationId, 5);
    
    if (emails.length === 0) {
      return res.json({ 
        success: true, 
        message: 'No new emails',
        offersCreated: 0 
      });
    }

    const createdOffers = [];

    for (const email of emails) {
      try {
        console.log(`[Gmail API] Processing email: ${email.subject}`);
        
        const offerData = await parseEmailToOffer(email);
        
        if (!offerData) {
          console.log(`[Gmail API] Could not parse email ${email.id}, skipping`);
          continue;
        }

        // Check if this Gmail message was already processed
        const existing = await db.select().from(offers).where(eq(offers.gmailMessageId, email.id)).limit(1);
        if (existing.length > 0) {
          console.log(`[Gmail API] Email ${email.id} already processed as offer #${existing[0].id}, skipping`);
          continue;
        }

        const currentUserId = req.session?.userId || (req as any).user?.id || 1;
        const currentOrgId = req.session?.organizationId || (req as any).user?.organizationId || null;
        
        const [newOffer] = await db.insert(offers).values({
          userId: currentUserId,
          organizationId: currentOrgId,
          gmailMessageId: email.id, // Track Gmail message ID for deduplication
          pickupAddress: offerData.pickUpAt,
          pickupCity: offerData.pickUpCity,
          pickupState: offerData.pickUpState,
          pickupContactName: offerData.pickUpContactName,
          pickupContactPhone: offerData.pickUpContactPhone,
          pickupZipCode: offerData.pickUpZip,
          pickupDate: offerData.pickupDate ? new Date(offerData.pickupDate) : null,
          deliveryAddress: offerData.deliverTo,
          deliveryCity: offerData.deliverCity,
          deliveryState: offerData.deliverState,
          deliveryContactName: offerData.deliverContactName,
          deliveryContactPhone: offerData.deliverContactPhone,
          deliveryZipCode: offerData.deliverZip,
          deliveryDate: offerData.deliveryDate ? new Date(offerData.deliveryDate) : null,
          cargoDescription: offerData.cargoType,
          cargoWeight: offerData.weight,
          cargoDimensions: offerData.dimensions,
          palletCount: offerData.palletCount,
          piecesCount: offerData.piecesCount,
          price: offerData.price,
          specialInstructions: offerData.specialInstructions,
          brokerName: offerData.brokerName,
          brokerEmail: offerData.brokerEmail,
          brokerPhone: offerData.brokerPhone,
          brokerCompany: offerData.brokerCompany,
          status: 'pending',
        }).returning();

        console.log(`[Gmail API] Created offer #${newOffer.id} from email`);
        
        broadcastEvent({
          id: 0,
          organizationId: currentOrgId ?? 1,
          userId: req.session.userId || null,
          type: 'new_offer',
          entityType: 'offer',
          entityId: newOffer.id,
          createdAt: new Date(),
          isArchived: false,
          data: {
            offerId: newOffer.id,
            from: `${offerData.pickUpCity}, ${offerData.pickUpState}`,
            to: `${offerData.deliverCity}, ${offerData.deliverState}`,
            cargo: offerData.cargoType,
            price: offerData.price,
            source: 'email',
            message: `New freight offer from ${offerData.pickUpCity}, ${offerData.pickUpState} to ${offerData.deliverCity}, ${offerData.deliverState}`
          }
        });

        // Note: gmail.readonly scope doesn't allow marking messages as read
        // We use gmailMessageId for deduplication instead
        
        createdOffers.push(newOffer);
      } catch (error) {
        console.error(`[Gmail API] Error processing email ${email.id}:`, error);
      }
    }

    res.json({
      success: true,
      message: `Processed ${emails.length} emails, created ${createdOffers.length} offers`,
      offersCreated: createdOffers.length,
      offers: createdOffers
    });
  } catch (error) {
    console.error('[Gmail API] Error checking emails:', error);
    res.status(500).json({ 
      error: 'Failed to check emails',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

router.get('/test-connection', async (req: any, res) => {
  try {
    const organizationId = req.query.organizationId ? parseInt(req.query.organizationId) : req.session?.organizationId || null;
    const emails = await getUnreadEmails(organizationId, 1);
    res.json({
      success: true,
      message: 'Gmail connection successful',
      unreadCount: emails.length
    });
  } catch (error: any) {
    console.error('[Gmail API] Test connection failed:', error);
    
    const is403 = error.code === 403;
    
    res.status(is403 ? 403 : 500).json({
      success: false,
      error: 'Gmail connection failed',
      message: error instanceof Error ? error.message : 'Unknown error',
      code: error.code,
      needsReconnection: is403,
      instructions: is403 
        ? 'Gmail needs to be reconnected with read permissions. Go to Workspace → Connectors → Disconnect Gmail → Reconnect with full access'
        : undefined
    });
  }
});

// ==========================================
// EMAIL ROTATION POOL MANAGEMENT
// ==========================================

// Get pool status for an organization
router.get('/pool-status', async (req: any, res) => {
  try {
    const organizationId = req.query.organizationId ? parseInt(req.query.organizationId) : req.session?.organizationId;
    
    if (!organizationId) {
      return res.status(400).json({ error: 'Organization ID required' });
    }

    const poolStatus = await getPoolStatus(organizationId);
    
    // Get dispatch settings for pool configuration
    const settings = await db.query.dispatchSettings.findFirst({
      where: eq(dispatchSettings.organizationId, organizationId)
    });

    res.json({
      ...poolStatus,
      enablePoolRotation: settings?.enablePoolRotation || false,
      poolDailyLimit: settings?.poolDailyLimit || 450,
      notifyOnTokenExpiry: settings?.notifyOnTokenExpiry ?? true,
      bccArchiveEmail: settings?.bccArchiveEmail || null
    });
  } catch (error) {
    console.error('[Gmail Pool] Error getting pool status:', error);
    res.status(500).json({ error: 'Failed to get pool status' });
  }
});

// Get all Gmail tokens for an organization (both pool and dispatcher)
router.get('/tokens', async (req: any, res) => {
  try {
    const organizationId = req.query.organizationId ? parseInt(req.query.organizationId) : req.session?.organizationId;
    
    if (!organizationId) {
      return res.status(400).json({ error: 'Organization ID required' });
    }

    const tokens = await db.query.gmailTokens.findMany({
      where: eq(gmailTokens.organizationId, organizationId)
    });

    res.json({
      tokens: tokens.map(t => ({
        id: t.id,
        email: t.email,
        userId: t.userId,
        isAutoDispatchPool: t.isAutoDispatchPool || false,
        isPrimaryReplyEmail: t.isPrimaryReplyEmail || false,
        dailySentCount: t.dailySentCount || 0,
        tokenStatus: t.tokenStatus || 'active',
        lastError: t.lastError,
        createdAt: t.createdAt,
        updatedAt: t.updatedAt
      }))
    });
  } catch (error) {
    console.error('[Gmail Pool] Error getting tokens:', error);
    res.status(500).json({ error: 'Failed to get tokens' });
  }
});

// Update token pool settings
router.patch('/tokens/:tokenId', async (req: any, res) => {
  try {
    const tokenId = parseInt(req.params.tokenId);
    const { isAutoDispatchPool, isPrimaryReplyEmail } = req.body;

    const token = await db.query.gmailTokens.findFirst({
      where: eq(gmailTokens.id, tokenId)
    });

    if (!token) {
      return res.status(404).json({ error: 'Token not found' });
    }

    const updates: any = { updatedAt: new Date() };
    if (typeof isAutoDispatchPool === 'boolean') {
      updates.isAutoDispatchPool = isAutoDispatchPool;
      if (isAutoDispatchPool) {
        updates.tokenStatus = 'active';
        updates.dailySentCount = token.dailySentCount || 0;
        updates.dailySentResetAt = token.dailySentResetAt || new Date();
      }
    }
    if (typeof isPrimaryReplyEmail === 'boolean') {
      updates.isPrimaryReplyEmail = isPrimaryReplyEmail;
      // Only one can be primary reply email per org
      if (isPrimaryReplyEmail && token.organizationId) {
        await db.update(gmailTokens)
          .set({ isPrimaryReplyEmail: false, updatedAt: new Date() })
          .where(and(
            eq(gmailTokens.organizationId, token.organizationId),
            eq(gmailTokens.isPrimaryReplyEmail, true)
          ));
      }
    }

    await db.update(gmailTokens)
      .set(updates)
      .where(eq(gmailTokens.id, tokenId));

    res.json({ success: true, message: 'Token updated' });
  } catch (error) {
    console.error('[Gmail Pool] Error updating token:', error);
    res.status(500).json({ error: 'Failed to update token' });
  }
});

// Reset token status (reactivate invalid token)
router.post('/tokens/:tokenId/reset', async (req: any, res) => {
  try {
    const tokenId = parseInt(req.params.tokenId);

    await db.update(gmailTokens)
      .set({
        tokenStatus: 'active',
        lastError: null,
        dailySentCount: 0,
        dailySentResetAt: new Date(),
        updatedAt: new Date()
      })
      .where(eq(gmailTokens.id, tokenId));

    res.json({ success: true, message: 'Token reset successfully' });
  } catch (error) {
    console.error('[Gmail Pool] Error resetting token:', error);
    res.status(500).json({ error: 'Failed to reset token' });
  }
});

// Test token connection (try to refresh and validate)
router.post('/tokens/:tokenId/test', async (req: any, res) => {
  try {
    const tokenId = parseInt(req.params.tokenId);

    const token = await db.query.gmailTokens.findFirst({
      where: eq(gmailTokens.id, tokenId)
    });

    if (!token) {
      return res.status(404).json({ error: 'Token not found' });
    }

    // Try to refresh the token
    const { tryRefreshToken } = await import('../services/gmail-client');
    const newAccessToken = await tryRefreshToken(token);

    if (!newAccessToken) {
      // Mark token as invalid
      await db.update(gmailTokens)
        .set({
          tokenStatus: 'invalid',
          lastError: 'Connection test failed - token refresh failed',
          updatedAt: new Date()
        })
        .where(eq(gmailTokens.id, tokenId));
      
      return res.status(400).json({ error: 'Token refresh failed. Please re-authorize.' });
    }

    // Token is valid - ensure it's marked as active
    await db.update(gmailTokens)
      .set({
        tokenStatus: 'active',
        lastError: null,
        updatedAt: new Date()
      })
      .where(eq(gmailTokens.id, tokenId));

    res.json({ success: true, message: 'Token is valid', email: token.email });
  } catch (error) {
    console.error('[Gmail Pool] Error testing token:', error);
    res.status(500).json({ error: 'Failed to test token' });
  }
});

// Update pool settings in dispatch_settings
router.patch('/pool-settings', async (req: any, res) => {
  try {
    const organizationId = req.body.organizationId || req.session?.organizationId;
    
    if (!organizationId) {
      return res.status(400).json({ error: 'Organization ID required' });
    }

    const { enablePoolRotation, poolDailyLimit, notifyOnTokenExpiry, bccArchiveEmail } = req.body;
    
    const existing = await db.query.dispatchSettings.findFirst({
      where: eq(dispatchSettings.organizationId, organizationId)
    });

    const updates: any = { updatedAt: new Date() };
    if (typeof enablePoolRotation === 'boolean') updates.enablePoolRotation = enablePoolRotation;
    if (typeof poolDailyLimit === 'number') updates.poolDailyLimit = poolDailyLimit;
    if (typeof notifyOnTokenExpiry === 'boolean') updates.notifyOnTokenExpiry = notifyOnTokenExpiry;
    if (typeof bccArchiveEmail === 'string') updates.bccArchiveEmail = bccArchiveEmail || null;

    if (existing) {
      await db.update(dispatchSettings)
        .set(updates)
        .where(eq(dispatchSettings.organizationId, organizationId));
    } else {
      await db.insert(dispatchSettings).values({
        organizationId,
        ...updates
      });
    }

    res.json({ success: true, message: 'Pool settings updated' });
  } catch (error) {
    console.error('[Gmail Pool] Error updating pool settings:', error);
    res.status(500).json({ error: 'Failed to update pool settings' });
  }
});

export default router;
