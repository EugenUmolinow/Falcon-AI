# Falcon AI Broker Communication System - Source Code

**Copyright © 2024 FalconAI L.L.C-FZ**  
**All Rights Reserved.**

Полный исходный код (1,132 строк)

---

## FILE: server/services/gmail-send-service.ts (396 строк) - Email Sending Service

```typescript
import { getGmailClient } from './gmail-client';
import { db } from '../db';
import { brokerMessages, organizations, dispatchSettings, gmailTokens, users } from '../../shared/schema';
import { eq } from 'drizzle-orm';

interface SendEmailParams {
  userId: number;
  organizationId?: number | null;
  toEmail: string;
  subject: string;
  body: string;
  inReplyTo?: string | null; // For threading - reply to previous message
  bidId?: number | null;
  offerId?: number | null;
  orderId?: number | null;
  brokerId?: number | null;
  attachments?: Array<{
    fileName: string;
    fileUrl: string;
    fileSize: number;
    mimeType: string;
    uploadedAt: string;
    buffer?: Buffer; // File buffer for Gmail send
  }>;
}

interface SendEmailResult {
  success: boolean;
  messageId: string | null;
  brokerMessageId: number | null;
  error?: string;
}

export async function sendEmailViaBroker(params: SendEmailParams): Promise<SendEmailResult> {
  try {
    const {
      userId,
      organizationId,
      toEmail,
      subject,
      body,
      inReplyTo,
      bidId,
      offerId,
      orderId,
      brokerId,
      attachments,
    } = params;

    // PRIORITY: Check if user has their own Gmail integration
    // If yes → use user's email, if no → use organization's email
    let fromEmail = 'noreply@example.com'; // Fallback
    let useUserToken = false;
    
    if (userId) {
      // Check if this user has a Gmail token (personal integration)
      const userToken = await db.query.gmailTokens.findFirst({
        where: eq(gmailTokens.userId, userId)
      });
      
      if (userToken) {
        // User has Gmail integration → use their email
        const user = await db.query.users.findFirst({
          where: eq(users.id, userId)
        });
        if (user?.email) {
          fromEmail = user.email;
          useUserToken = true;
          console.log(`[Gmail Send] Using user email: ${fromEmail} (userId: ${userId})`);
        }
      }
    }
    
    // If user doesn't have Gmail integration, use organization's email
    if (!useUserToken && organizationId) {
      const org = await db.query.organizations.findFirst({
        where: eq(organizations.id, organizationId)
      });
      if (org?.emailAddress) {
        fromEmail = org.emailAddress;
        console.log(`[Gmail Send] Using organization email: ${fromEmail} (orgId: ${organizationId})`);
      }
    }

    // Get Gmail client (will choose user token if available, otherwise org token)
    const gmail = await getGmailClient(organizationId, userId);

    const utf8Subject = `=?utf-8?B?${Buffer.from(subject).toString('base64')}?=`;
    let message: string;

    // Build message with or without attachments
    if (attachments && attachments.length > 0) {
      // Create multipart/mixed message with attachments
      const boundary = `----=_Part_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      const messageParts = [
        `From: ${fromEmail}`,
        `To: ${toEmail}`,
        `Subject: ${utf8Subject}`,
        `MIME-Version: 1.0`,
        `Content-Type: multipart/mixed; boundary="${boundary}"`,
      ];

      // Add In-Reply-To header for threading if provided
      if (inReplyTo) {
        messageParts.push(`In-Reply-To: ${inReplyTo}`);
        messageParts.push(`References: ${inReplyTo}`);
      }

      messageParts.push('');
      
      // Add HTML body part
      messageParts.push(`--${boundary}`);
      messageParts.push(`Content-Type: text/html; charset=utf-8`);
      messageParts.push(`Content-Transfer-Encoding: base64`);
      messageParts.push('');
      messageParts.push(Buffer.from(body).toString('base64'));
      messageParts.push('');

      // Add each attachment
      for (const attachment of attachments) {
        if (!attachment.buffer) continue;

        messageParts.push(`--${boundary}`);
        messageParts.push(`Content-Type: ${attachment.mimeType}; name="${attachment.fileName}"`);
        messageParts.push(`Content-Disposition: attachment; filename="${attachment.fileName}"`);
        messageParts.push(`Content-Transfer-Encoding: base64`);
        messageParts.push('');
        messageParts.push(attachment.buffer.toString('base64'));
        messageParts.push('');
      }

      // End boundary
      messageParts.push(`--${boundary}--`);
      
      message = messageParts.join('\r\n');
    } else {
      // Simple HTML message without attachments
      const messageParts = [
        `From: ${fromEmail}`,
        `To: ${toEmail}`,
        `Subject: ${utf8Subject}`,
        `MIME-Version: 1.0`,
        `Content-Type: text/html; charset=utf-8`,
        `Content-Transfer-Encoding: base64`,
      ];

      // Add In-Reply-To header for threading if provided
      if (inReplyTo) {
        messageParts.push(`In-Reply-To: ${inReplyTo}`);
        messageParts.push(`References: ${inReplyTo}`);
      }

      messageParts.push('');
      messageParts.push(Buffer.from(body).toString('base64'));

      message = messageParts.join('\r\n');
    }

    // Encode message in base64url format
    const encodedMessage = Buffer.from(message)
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');

    // Send email via Gmail API
    const response = await gmail.users.messages.send({
      userId: 'me',
      requestBody: {
        raw: encodedMessage,
      },
    });

    const gmailShortId = response.data.id || null;
    
    // Get the full Message-ID header from the sent message
    // This is what email clients will use in In-Reply-To header
    let gmailMessageId = gmailShortId;
    if (gmailShortId) {
      try {
        const messageDetails = await gmail.users.messages.get({
          userId: 'me',
          id: gmailShortId,
          format: 'metadata',
          metadataHeaders: ['Message-ID'],
        });
        
        const messageIdHeader = messageDetails.data.payload?.headers?.find(
          h => h.name?.toLowerCase() === 'message-id'
        );
        
        if (messageIdHeader?.value) {
          // Strip angle brackets to match the format used in inReplyTo lookup
          gmailMessageId = messageIdHeader.value.replace(/^<|>$/g, '');
          console.log('[Gmail Send] Full Message-ID:', gmailMessageId);
        }
      } catch (error) {
        console.error('[Gmail Send] Failed to get Message-ID header:', error);
        // Fallback to short ID
      }
    }

    console.log('[Gmail Send] Email sent successfully:', {
      to: toEmail,
      subject,
      gmailMessageId,
      attachmentCount: attachments?.length || 0,
    });

    // Prepare attachments metadata for storage (without buffer)
    const attachmentsMetadata = attachments?.map(att => ({
      fileName: att.fileName,
      fileUrl: att.fileUrl,
      fileSize: att.fileSize,
      mimeType: att.mimeType,
      uploadedAt: att.uploadedAt,
    }));

    // Save outgoing message to broker_messages table
    const [savedMessage] = await db.insert(brokerMessages).values({
      organizationId: organizationId || null,
      bidId: bidId || null,
      orderId: orderId || null,
      offerId: offerId || null,
      brokerId: brokerId || null,
      direction: 'outgoing',
      sentVia: 'gmail',
      fromEmail,
      toEmail,
      subject,
      body,
      attachments: attachmentsMetadata || null,
      gmailMessageId,
      inReplyTo: inReplyTo || null,
      metadata: {
        userId,
        sentAt: new Date().toISOString(),
      },
    }).returning();

    return {
      success: true,
      messageId: gmailMessageId,
      brokerMessageId: savedMessage.id,
    };
  } catch (error: any) {
    console.error('[Gmail Send] Error sending email:', error);
    return {
      success: false,
      messageId: null,
      brokerMessageId: null,
      error: error.message || 'Failed to send email',
    };
  }
}

export async function sendBidEmailToBroker(params: {
  userId: number;
  organizationId?: number | null;
  bidId?: number; // Optional - can be undefined for drafts
  brokerId: number;
  brokerEmail: string;
  brokerName?: string;
  offerDetails: {
    pickupCity: string;
    pickupState: string;
    deliveryCity: string;
    deliveryState: string;
    cargoDescription?: string;
    distanceMiles?: number;
  };
  bidDetails: {
    brokerPrice: number;
    vehicleType?: string;
    notes?: string;
  };
  inReplyTo?: string | null; // For threading with original offer email
}): Promise<SendEmailResult> {
  const {
    userId,
    organizationId,
    bidId,
    brokerId,
    brokerEmail,
    brokerName,
    offerDetails,
    bidDetails,
    inReplyTo,
  } = params;

  // Load organization-specific email signature from dispatch settings
  let emailSignature = "Best regards,<br>Falcon AI TMS Team"; // Default fallback
  if (organizationId) {
    const settings = await db.query.dispatchSettings.findFirst({
      where: eq(dispatchSettings.organizationId, organizationId)
    });
    if (settings?.emailSignature) {
      // Convert \n to <br> for HTML
      emailSignature = settings.emailSignature.replace(/\n/g, '<br>');
    }
  }

  const subject = `Bid Offer: ${offerDetails.pickupCity}, ${offerDetails.pickupState} → ${offerDetails.deliveryCity}, ${offerDetails.deliveryState}`;

  const body = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: #1976d2; color: white; padding: 15px; text-align: center; border-radius: 5px; }
    .content { padding: 20px; background: #f5f5f5; margin-top: 10px; border-radius: 5px; }
    .detail-row { margin: 10px 0; }
    .label { font-weight: bold; color: #666; }
    .value { color: #333; }
    .price { font-size: 24px; color: #1976d2; font-weight: bold; }
    .footer { margin-top: 20px; font-size: 12px; color: #999; text-align: center; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h2>Bid Offer from Falcon AI TMS</h2>
    </div>
    <div class="content">
      ${brokerName ? `<p>Dear ${brokerName},</p>` : '<p>Hello,</p>'}
      
      <p>We would like to submit the following bid for your freight offer:</p>
      
      <div class="detail-row">
        <span class="label">Route:</span>
        <span class="value">${offerDetails.pickupCity}, ${offerDetails.pickupState} → ${offerDetails.deliveryCity}, ${offerDetails.deliveryState}</span>
      </div>
      
      ${offerDetails.distanceMiles ? `
      <div class="detail-row">
        <span class="label">Distance:</span>
        <span class="value">${offerDetails.distanceMiles.toFixed(0)} miles</span>
      </div>
      ` : ''}
      
      ${offerDetails.cargoDescription ? `
      <div class="detail-row">
        <span class="label">Cargo:</span>
        <span class="value">${offerDetails.cargoDescription}</span>
      </div>
      ` : ''}
      
      ${bidDetails.vehicleType ? `
      <div class="detail-row">
        <span class="label">Vehicle Type:</span>
        <span class="value">${bidDetails.vehicleType}</span>
      </div>
      ` : ''}
      
      <div class="detail-row" style="margin-top: 20px;">
        <span class="label">Our Bid:</span>
        <div class="price">$${bidDetails.brokerPrice.toFixed(2)}</div>
      </div>
      
      ${bidDetails.notes ? `
      <div class="detail-row" style="margin-top: 20px;">
        <span class="label">Additional Notes:</span>
        <p class="value">${bidDetails.notes}</p>
      </div>
      ` : ''}
      
      <p style="margin-top: 30px;">
        Please confirm this bid at your earliest convenience. We look forward to working with you.
      </p>
      
      <p>
        ${emailSignature}
      </p>
    </div>
    <div class="footer">
      This is an automated message from Falcon AI TMS. Please do not reply directly to this email.
    </div>
  </div>
</body>
</html>
  `.trim();

  return sendEmailViaBroker({
    userId,
    organizationId,
    toEmail: brokerEmail,
    subject,
    body,
    inReplyTo,
    bidId,
    brokerId,
  });
}
```

---

## FILE: server/services/gmail-client.ts (245 строк) - Gmail API Client Wrapper

```typescript
import { google } from 'googleapis';
import { db } from '../db';
import { gmailTokens, organizations } from '../../shared/schema';
import { eq } from 'drizzle-orm';

const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID!;
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET!;
const REDIRECT_URI = process.env.GOOGLE_REDIRECT_URI || 
  `https://${process.env.REPLIT_DEV_DOMAIN}/api/gmail/callback`;

const SCOPES = [
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/gmail.send'
];

// Debug logging - DO NOT LOG FULL SECRETS IN PRODUCTION
console.log('[Gmail OAuth] Configuration loaded:');
console.log('[Gmail OAuth] Client ID length:', GOOGLE_CLIENT_ID?.length || 0);
console.log('[Gmail OAuth] Client ID first 20 chars:', GOOGLE_CLIENT_ID?.substring(0, 20) || 'MISSING');
console.log('[Gmail OAuth] Client ID has leading space:', GOOGLE_CLIENT_ID?.startsWith(' '));
console.log('[Gmail OAuth] Client ID has trailing space:', GOOGLE_CLIENT_ID?.endsWith(' '));
console.log('[Gmail OAuth] Client Secret length:', GOOGLE_CLIENT_SECRET?.length || 0);
console.log('[Gmail OAuth] Redirect URI:', REDIRECT_URI);

// Create OAuth2 client with optional dynamic redirect URI
export function getOAuth2Client(redirectUri?: string) {
  const uri = redirectUri || REDIRECT_URI;
  return new google.auth.OAuth2(
    GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET,
    uri
  );
}

// Generate authorization URL for user to consent
export function getAuthUrl(redirectUri?: string) {
  const oauth2Client = getOAuth2Client(redirectUri);
  
  const authUrl = oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: SCOPES,
    prompt: 'consent', // Force consent screen to get refresh token
  });
  
  console.log('[Gmail OAuth] Generated auth URL:', authUrl);
  console.log('[Gmail OAuth] Using redirect URI:', redirectUri || REDIRECT_URI);
  console.log('[Gmail OAuth] Auth URL contains client_id with leading space:', authUrl.includes('client_id=+') || authUrl.includes('client_id=%20'));
  
  return authUrl;
}

// Exchange authorization code for tokens and save to database
export async function handleOAuthCallback(code: string, userId: number, organizationId?: number | null, redirectUri?: string) {
  const oauth2Client = getOAuth2Client(redirectUri);
  
  try {
    const { tokens } = await oauth2Client.getToken(code);
    
    if (!tokens.access_token || !tokens.refresh_token) {
      throw new Error('Missing tokens from OAuth response');
    }
    
    const expiresAt = tokens.expiry_date 
      ? new Date(tokens.expiry_date) 
      : new Date(Date.now() + 3600 * 1000);
    
    // Save or update tokens in database
    // If organizationId is provided, look for token for that organization
    // Otherwise look for token for the user
    const existingToken = organizationId 
      ? await db.query.gmailTokens.findFirst({
          where: eq(gmailTokens.organizationId, organizationId)
        })
      : await db.query.gmailTokens.findFirst({
          where: eq(gmailTokens.userId, userId)
        });
    
    if (existingToken) {
      await db.update(gmailTokens)
        .set({
          accessToken: tokens.access_token,
          refreshToken: tokens.refresh_token,
          expiresAt,
          scope: tokens.scope || SCOPES.join(' '),
          updatedAt: new Date(),
        })
        .where(eq(gmailTokens.id, existingToken.id));
    } else {
      await db.insert(gmailTokens).values({
        userId,
        organizationId: organizationId || null,
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token,
        expiresAt,
        scope: tokens.scope || SCOPES.join(' '),
      });
    }
    
    console.log('[Gmail OAuth] Tokens saved successfully for user:', userId, 'organization:', organizationId || 'none');
    
    // Get user's email from Gmail API and update organization settings
    if (organizationId) {
      try {
        oauth2Client.setCredentials({ access_token: tokens.access_token });
        const gmail = google.gmail({ version: 'v1', auth: oauth2Client });
        const profile = await gmail.users.getProfile({ userId: 'me' });
        const userEmail = profile.data.emailAddress;
        
        if (userEmail) {
          await db.update(organizations)
            .set({
              emailAddress: userEmail,
              gmailConfigured: true,
              updatedAt: new Date(),
            })
            .where(eq(organizations.id, organizationId));
          
          console.log('[Gmail OAuth] Updated organization', organizationId, 'email to:', userEmail);
        }
      } catch (profileError) {
        console.error('[Gmail OAuth] Error getting user profile:', profileError);
      }
    }
    
    return true;
  } catch (error) {
    console.error('[Gmail OAuth] Error exchanging code for tokens:', error);
    throw error;
  }
}

// Get valid access token (refresh if expired)
// Uses priority fallback logic: userId → organizationId → shared token (NULL)
async function getValidAccessToken(organizationId?: number | null, userId?: number | null): Promise<string> {
  let tokenRecord;
  
  // Strategy 1 (HIGHEST PRIORITY): If userId provided, try user's personal Gmail token
  if (userId !== undefined && userId !== null) {
    tokenRecord = await db.query.gmailTokens.findFirst({
      where: eq(gmailTokens.userId, userId)
    });
    
    if (tokenRecord) {
      console.log('[Gmail Client] Using user personal token (userId:', userId, ')');
    }
  }
  
  // Strategy 2: If organizationId provided, try organization-specific token
  if (!tokenRecord && organizationId !== undefined && organizationId !== null) {
    tokenRecord = await db.query.gmailTokens.findFirst({
      where: eq(gmailTokens.organizationId, organizationId)
    });
    
    if (tokenRecord) {
      console.log('[Gmail Client] Using organization token (orgId:', organizationId, ')');
    }
  }
  
  // Strategy 3: Fallback to shared token (organizationId = NULL) if nothing found
  if (!tokenRecord) {
    const allTokens = await db.query.gmailTokens.findMany();
    tokenRecord = allTokens.find(t => t.organizationId === null);
    
    if (tokenRecord) {
      console.log('[Gmail Client] Using shared/fallback token (organizationId=NULL)');
    }
  }
  
  if (!tokenRecord) {
    throw new Error('Gmail not connected. Please authorize Gmail access first.');
  }
  
  const oauth2Client = getOAuth2Client();
  oauth2Client.setCredentials({
    access_token: tokenRecord.accessToken,
    refresh_token: tokenRecord.refreshToken,
    expiry_date: new Date(tokenRecord.expiresAt).getTime(),
  });
  
  // Check if token is expired or will expire in next 5 minutes
  const needsRefresh = new Date(tokenRecord.expiresAt).getTime() <= Date.now() + 5 * 60 * 1000;
  
  if (needsRefresh) {
    console.log('[Gmail Client] Token expired, refreshing...');
    
    try {
      const { credentials } = await oauth2Client.refreshAccessToken();
      
      if (!credentials.access_token) {
        throw new Error('Failed to refresh access token');
      }
      
      const newExpiresAt = credentials.expiry_date 
        ? new Date(credentials.expiry_date) 
        : new Date(Date.now() + 3600 * 1000);
      
      // Update tokens in database
      await db.update(gmailTokens)
        .set({
          accessToken: credentials.access_token,
          expiresAt: newExpiresAt,
          updatedAt: new Date(),
        })
        .where(eq(gmailTokens.id, tokenRecord.id));
      
      console.log('[Gmail Client] Access token refreshed successfully');
      return credentials.access_token;
    } catch (error) {
      console.error('[Gmail Client] Error refreshing token:', error);
      throw new Error('Failed to refresh Gmail access token. Please re-authorize.');
    }
  }
  
  return tokenRecord.accessToken;
}

// Get Gmail client with valid authentication
// Priority: userId (personal) → organizationId → shared token
export async function getGmailClient(organizationId?: number | null, userId?: number | null) {
  const accessToken = await getValidAccessToken(organizationId, userId);
  
  const oauth2Client = new google.auth.OAuth2();
  oauth2Client.setCredentials({
    access_token: accessToken
  });
  
  return google.gmail({ version: 'v1', auth: oauth2Client });
}

// Check if organization has connected Gmail (or if there's a fallback token)
export async function isGmailConnected(organizationId?: number | null): Promise<boolean> {
  // Check for organization-specific token
  if (organizationId !== undefined && organizationId !== null) {
    const orgToken = await db.query.gmailTokens.findFirst({
      where: eq(gmailTokens.organizationId, organizationId)
    });
    if (orgToken) return true;
  }
  
  // Check for fallback/shared token
  const allTokens = await db.query.gmailTokens.findMany();
  const sharedToken = allTokens.find(t => t.organizationId === null);
  
  return !!sharedToken;
}
```

---

## FILE: server/routes/gmail.ts (292 строк) - OAuth2 & API Routes

```typescript
import { Router } from 'express';
import { getUnreadEmails } from '../services/gmail-service';
import { parseEmailToOffer } from '../services/email-to-offer-parser';
import { db } from '../db';
import { offers } from '../../shared/schema';
import { broadcastEvent } from '../websocket-utils';
import { getAuthUrl, handleOAuthCallback, isGmailConnected } from '../services/gmail-client';
import { eq } from 'drizzle-orm';

const router = Router();

// OAuth2 Authorization flow
// Optional query param: ?organizationId=X to connect Gmail for specific organization
router.get('/auth', async (req: any, res) => {
  try {
    console.log('[Gmail Auth] Generating authorization URL...');
    const organizationId = req.query.organizationId ? parseInt(req.query.organizationId) : null;
    const userId = req.session?.userId || 1;
    
    // Generate dynamic redirect URI based on current host
    const protocol = req.secure || req.get('x-forwarded-proto') === 'https' ? 'https' : 'http';
    const host = req.get('host');
    const redirectUri = `${protocol}://${host}/api/gmail/callback`;
    
    console.log('[Gmail Auth] Dynamic redirect URI:', redirectUri);
    console.log('[Gmail Auth] Request host:', host);
    console.log('[Gmail Auth] Request protocol:', protocol);
    
    // Store organizationId, userId, and redirectUri in session for callback
    req.session.gmailOAuthOrgId = organizationId;
    req.session.gmailOAuthUserId = userId;
    req.session.gmailOAuthRedirectUri = redirectUri;
    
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
    const userId = req.session?.gmailOAuthUserId || req.session?.userId || 1;
    const organizationId = req.session?.gmailOAuthOrgId || null;
    const redirectUri = req.session?.gmailOAuthRedirectUri;
    console.log('[Gmail Callback] Processing for userId:', userId, 'organizationId:', organizationId);
    console.log('[Gmail Callback] Using redirect URI:', redirectUri);
    
    await handleOAuthCallback(code, userId, organizationId, redirectUri);
    
    // Clear session values
    delete req.session.gmailOAuthOrgId;
    delete req.session.gmailOAuthUserId;
    delete req.session.gmailOAuthRedirectUri;
    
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
    const connected = await isGmailConnected(organizationId);
    
    res.json({
      connected,
      organizationId: organizationId || null,
      message: connected 
        ? 'Gmail is connected and ready' 
        : 'Gmail not connected. Please authorize access.',
      authUrl: connected ? null : `/api/gmail/auth${organizationId ? `?organizationId=${organizationId}` : ''}`
    });
  } catch (error) {
    console.error('[Gmail] Connection status error:', error);
    res.status(500).json({
      error: 'Failed to check Gmail connection status',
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

export default router;
```

---

## FILE: server/services/gmail-service.ts (199 строк) - Email Reading & Parsing

```typescript
import { getGmailClient } from './gmail-client';
import { gmail_v1 } from 'googleapis';

export interface EmailAttachment {
  attachmentId: string; // Gmail attachment ID for downloading
  filename: string;
  mimeType: string;
  size: number;
}

export interface EmailMessage {
  id: string;
  threadId: string;
  subject: string;
  from: string;
  to: string;
  date: Date;
  body: string;
  snippet: string;
  inReplyTo?: string;
  attachments?: EmailAttachment[];
}

export async function getUnreadEmails(organizationId?: number | null, maxResults: number = 10): Promise<EmailMessage[]> {
  try {
    const gmail = await getGmailClient(organizationId);
    
    const response = await gmail.users.messages.list({
      userId: 'me',
      q: 'is:unread',
      maxResults,
    });

    const messages = response.data.messages || [];
    
    if (messages.length === 0) {
      console.log('[Gmail] No unread messages found');
      return [];
    }

    const emailPromises = messages.map(async (message) => {
      const msg = await gmail.users.messages.get({
        userId: 'me',
        id: message.id!,
        format: 'full',
      });

      return parseEmailMessage(msg.data);
    });

    const emails = await Promise.all(emailPromises);
    console.log(`[Gmail] Retrieved ${emails.length} unread messages`);
    
    return emails;
  } catch (error) {
    console.error('[Gmail] Error fetching emails:', error);
    throw error;
  }
}

// Note: markAsRead() removed - gmail.readonly scope doesn't allow message modification
// System uses gmailMessageId field for deduplication instead

function parseEmailMessage(message: gmail_v1.Schema$Message): EmailMessage {
  const headers = message.payload?.headers || [];
  
  const getHeader = (name: string): string => {
    const header = headers.find(h => h.name?.toLowerCase() === name.toLowerCase());
    return header?.value || '';
  };

  const subject = getHeader('Subject');
  const from = getHeader('From');
  const to = getHeader('To');
  const dateStr = getHeader('Date');
  const inReplyTo = getHeader('In-Reply-To');
  const date = dateStr ? new Date(dateStr) : new Date();

  let body = '';
  const attachments: EmailAttachment[] = [];
  
  // Parse body and attachments from message parts
  const parseParts = (parts: gmail_v1.Schema$MessagePart[]) => {
    for (const part of parts) {
      // Check if this part has nested parts (multipart)
      if (part.parts) {
        parseParts(part.parts);
        continue;
      }

      // Extract body from text/plain or text/html parts
      if ((part.mimeType === 'text/plain' || part.mimeType === 'text/html') && part.body?.data && !body) {
        body = Buffer.from(part.body.data, 'base64').toString('utf-8');
      }

      // Extract attachments
      if (part.filename && part.body?.attachmentId) {
        attachments.push({
          attachmentId: part.body.attachmentId,
          filename: part.filename,
          mimeType: part.mimeType || 'application/octet-stream',
          size: part.body.size || 0,
        });
      }
    }
  };

  // Parse message body and attachments
  if (message.payload?.body?.data) {
    body = Buffer.from(message.payload.body.data, 'base64').toString('utf-8');
  } else if (message.payload?.parts) {
    parseParts(message.payload.parts);
  }

  body = body.replace(/<[^>]*>/g, '').trim();

  return {
    id: message.id!,
    threadId: message.threadId!,
    subject,
    from,
    to,
    date,
    body,
    snippet: message.snippet || '',
    inReplyTo: inReplyTo || undefined,
    attachments: attachments.length > 0 ? attachments : undefined,
  };
}

export async function downloadAttachment(
  messageId: string,
  attachmentId: string,
  organizationId?: number | null
): Promise<Buffer> {
  try {
    const gmail = await getGmailClient(organizationId);
    
    const attachment = await gmail.users.messages.attachments.get({
      userId: 'me',
      messageId: messageId,
      id: attachmentId,
    });

    if (!attachment.data.data) {
      throw new Error('No attachment data received');
    }

    // Gmail returns base64url-encoded data
    const buffer = Buffer.from(attachment.data.data, 'base64url');
    return buffer;
  } catch (error) {
    console.error('[Gmail] Error downloading attachment:', error);
    throw error;
  }
}

export async function searchEmailsByBroker(
  brokerEmail: string,
  hoursBack: number = 48,
  organizationId?: number | null,
  maxResults: number = 20
): Promise<EmailMessage[]> {
  try {
    const gmail = await getGmailClient(organizationId);
    
    const query = `from:${brokerEmail} is:unread newer_than:${hoursBack}h`;
    
    const response = await gmail.users.messages.list({
      userId: 'me',
      q: query,
      maxResults,
    });

    const messages = response.data.messages || [];
    
    if (messages.length === 0) {
      return [];
    }

    const emailPromises = messages.map(async (message) => {
      const msg = await gmail.users.messages.get({
        userId: 'me',
        id: message.id!,
        format: 'full',
      });

      return parseEmailMessage(msg.data);
    });

    const emails = await Promise.all(emailPromises);
    console.log(`[Gmail] Found ${emails.length} unread messages from ${brokerEmail}`);
    
    return emails;
  } catch (error) {
    console.error(`[Gmail] Error searching emails from ${brokerEmail}:`, error);
    return [];
  }
}
```

---

**Итого:** 1,132 строк кода  
**Язык:** TypeScript 5.0+  
**Лицензия:** Proprietary  
**Правообладатель:** FalconAI L.L.C-FZ, Dubai, U.A.E.
