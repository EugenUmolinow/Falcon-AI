import { google } from 'googleapis';
import { db } from '../db';
import { gmailTokens, organizations } from '../../shared/schema';
import { eq, and } from 'drizzle-orm';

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
// addToPool=true means search by email (allows multiple Gmail accounts per user in the pool)
export async function handleOAuthCallback(code: string, userId: number, organizationId?: number | null, redirectUri?: string, addToPool: boolean = false) {
  const oauth2Client = getOAuth2Client(redirectUri);
  
  try {
    const { tokens } = await oauth2Client.getToken(code);
    
    if (!tokens.access_token || !tokens.refresh_token) {
      throw new Error('Missing tokens from OAuth response');
    }
    
    const expiresAt = tokens.expiry_date 
      ? new Date(tokens.expiry_date) 
      : new Date(Date.now() + 3600 * 1000);
    
    // Get Gmail email address from the authorized account
    let userEmail: string | null = null;
    try {
      oauth2Client.setCredentials({ access_token: tokens.access_token });
      const gmail = google.gmail({ version: 'v1', auth: oauth2Client });
      const profile = await gmail.users.getProfile({ userId: 'me' });
      userEmail = profile.data.emailAddress || null;
      console.log('[Gmail OAuth] Authorized Gmail account:', userEmail);
    } catch (profileError) {
      console.error('[Gmail OAuth] Error getting user profile:', profileError);
    }
    
    // Save or update tokens in database
    // Always search by email+organizationId to allow multiple Gmail accounts per organization
    // Only update if the same email exists, otherwise create new token
    let existingToken;
    
    if (userEmail && organizationId) {
      // Search by email+orgId - allows multiple Gmail accounts per organization
      existingToken = await db.query.gmailTokens.findFirst({
        where: and(
          eq(gmailTokens.email, userEmail),
          eq(gmailTokens.organizationId, organizationId)
        )
      });
      console.log('[Gmail OAuth] Searching by email', userEmail, 'in org', organizationId, 'found:', !!existingToken);
    } else if (userEmail) {
      // No org - search by email only
      existingToken = await db.query.gmailTokens.findFirst({
        where: eq(gmailTokens.email, userEmail)
      });
      console.log('[Gmail OAuth] Searching by email only', userEmail, 'found:', !!existingToken);
    } else {
      // Fallback: no email info, search by userId
      existingToken = await db.query.gmailTokens.findFirst({
        where: eq(gmailTokens.userId, userId)
      });
    }
    
    if (existingToken) {
      await db.update(gmailTokens)
        .set({
          accessToken: tokens.access_token,
          refreshToken: tokens.refresh_token,
          email: userEmail,
          expiresAt,
          scope: tokens.scope || SCOPES.join(' '),
          updatedAt: new Date(),
          ...(addToPool ? {
            isAutoDispatchPool: true,
            tokenStatus: 'active',
            dailySentCount: 0,
            dailySentResetAt: new Date()
          } : {})
        })
        .where(eq(gmailTokens.id, existingToken.id));
      console.log('[Gmail OAuth] Updated existing token #' + existingToken.id + ' for user:', userId, 'email:', userEmail, 'addToPool:', addToPool);
    } else {
      await db.insert(gmailTokens).values({
        userId,
        organizationId: organizationId || null,
        email: userEmail,
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token,
        expiresAt,
        scope: tokens.scope || SCOPES.join(' '),
        ...(addToPool ? {
          isAutoDispatchPool: true,
          tokenStatus: 'active',
          dailySentCount: 0,
          dailySentResetAt: new Date()
        } : {})
      });
      console.log('[Gmail OAuth] Created new token for user:', userId, 'email:', userEmail, 'addToPool:', addToPool);
    }
    
    console.log('[Gmail OAuth] Tokens saved successfully for user:', userId, 'organization:', organizationId || 'none');
    
    // Update organization gmailConfigured flag only (don't overwrite emailAddress - multiple users can have Gmail)
    if (organizationId) {
      await db.update(organizations)
        .set({
          gmailConfigured: true,
          updatedAt: new Date(),
        })
        .where(eq(organizations.id, organizationId));
      
      console.log('[Gmail OAuth] Marked organization', organizationId, 'as Gmail configured');
    }
    
    return true;
  } catch (error) {
    console.error('[Gmail OAuth] Error exchanging code for tokens:', error);
    throw error;
  }
}

// Try to get valid access token from a single token record
// Returns token string if successful, null if failed
export async function tryRefreshToken(tokenRecord: typeof gmailTokens.$inferSelect): Promise<string | null> {
  const oauth2Client = getOAuth2Client();
  oauth2Client.setCredentials({
    access_token: tokenRecord.accessToken,
    refresh_token: tokenRecord.refreshToken,
    expiry_date: new Date(tokenRecord.expiresAt).getTime(),
  });
  
  // Check if token is expired or will expire in next 5 minutes
  const needsRefresh = new Date(tokenRecord.expiresAt).getTime() <= Date.now() + 5 * 60 * 1000;
  
  if (needsRefresh) {
    console.log(`[Gmail Client] Token expired for ${tokenRecord.email}, refreshing...`);
    
    try {
      const { credentials } = await oauth2Client.refreshAccessToken();
      
      if (!credentials.access_token) {
        console.error(`[Gmail Client] No access token returned for ${tokenRecord.email}`);
        return null;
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
      
      console.log(`[Gmail Client] ✓ Token refreshed for ${tokenRecord.email}`);
      return credentials.access_token;
    } catch (error: any) {
      console.error(`[Gmail Client] ✗ Failed to refresh token for ${tokenRecord.email}:`, error?.message || error);
      return null;
    }
  }
  
  return tokenRecord.accessToken;
}

// Get valid access token (refresh if expired)
// Uses priority fallback logic: userId → organizationId (try ALL tokens) → shared token (NULL)
async function getValidAccessToken(organizationId?: number | null, userId?: number | null): Promise<string> {
  // Strategy 1 (HIGHEST PRIORITY): If userId provided, try user's personal Gmail token
  if (userId !== undefined && userId !== null) {
    const tokenRecord = await db.query.gmailTokens.findFirst({
      where: eq(gmailTokens.userId, userId)
    });
    
    if (tokenRecord) {
      console.log('[Gmail Client] Trying user personal token (userId:', userId, ')');
      const accessToken = await tryRefreshToken(tokenRecord);
      if (accessToken) return accessToken;
    }
  }
  
  // Strategy 2: If organizationId provided, try ALL organization tokens (newest first)
  if (organizationId !== undefined && organizationId !== null) {
    const orgTokens = await db.query.gmailTokens.findMany({
      where: eq(gmailTokens.organizationId, organizationId),
      orderBy: (tokens, { desc }) => [desc(tokens.updatedAt)]
    });
    
    console.log(`[Gmail Client] Found ${orgTokens.length} token(s) for org ${organizationId}`);
    
    for (const tokenRecord of orgTokens) {
      console.log(`[Gmail Client] Trying org token: ${tokenRecord.email}`);
      const accessToken = await tryRefreshToken(tokenRecord);
      if (accessToken) {
        console.log(`[Gmail Client] ✓ Using token: ${tokenRecord.email}`);
        return accessToken;
      }
    }
  }
  
  // Strategy 3: Fallback to shared token (organizationId = NULL) if nothing found
  const sharedTokens = await db.query.gmailTokens.findMany({
    orderBy: (tokens, { desc }) => [desc(tokens.updatedAt)]
  });
  const sharedToken = sharedTokens.find(t => t.organizationId === null);
  
  if (sharedToken) {
    console.log('[Gmail Client] Trying shared/fallback token');
    const accessToken = await tryRefreshToken(sharedToken);
    if (accessToken) return accessToken;
  }
  
  throw new Error('Gmail not connected or all tokens expired. Please authorize Gmail access.');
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

// Get all Gmail tokens for an organization (for monitoring ALL mailboxes in the pool)
export async function getAllOrgTokensWithClients(organizationId: number): Promise<Array<{ email: string; client: ReturnType<typeof google.gmail> }>> {
  const orgTokens = await db.query.gmailTokens.findMany({
    where: eq(gmailTokens.organizationId, organizationId),
    orderBy: (tokens, { desc }) => [desc(tokens.updatedAt)]
  });
  
  const validClients: Array<{ email: string; client: ReturnType<typeof google.gmail> }> = [];
  
  for (const tokenRecord of orgTokens) {
    const accessToken = await tryRefreshToken(tokenRecord);
    if (accessToken) {
      const oauth2Client = new google.auth.OAuth2();
      oauth2Client.setCredentials({ access_token: accessToken });
      validClients.push({
        email: tokenRecord.email,
        client: google.gmail({ version: 'v1', auth: oauth2Client })
      });
    }
  }
  
  console.log(`[Gmail Client] Got ${validClients.length}/${orgTokens.length} valid clients for org ${organizationId}`);
  return validClients;
}

// Get Gmail client by specific email address (for multi-user Gmail support)
// Used when we need to check a specific mailbox (e.g., for broker replies)
export async function getGmailClientByEmail(email: string): Promise<{ client: ReturnType<typeof google.gmail> | null; error?: string }> {
  try {
    const tokenRecord = await db.query.gmailTokens.findFirst({
      where: eq(gmailTokens.email, email)
    });
    
    if (!tokenRecord) {
      return { client: null, error: `No Gmail token found for ${email}` };
    }
    
    const oauth2Client = getOAuth2Client();
    oauth2Client.setCredentials({
      access_token: tokenRecord.accessToken,
      refresh_token: tokenRecord.refreshToken,
      expiry_date: new Date(tokenRecord.expiresAt).getTime(),
    });
    
    // Check if token needs refresh
    const needsRefresh = new Date(tokenRecord.expiresAt).getTime() <= Date.now() + 5 * 60 * 1000;
    
    if (needsRefresh) {
      console.log(`[Gmail Client] Token expired for ${email}, refreshing...`);
      
      try {
        const { credentials } = await oauth2Client.refreshAccessToken();
        
        if (!credentials.access_token) {
          return { client: null, error: `Failed to refresh token for ${email}` };
        }
        
        const newExpiresAt = credentials.expiry_date 
          ? new Date(credentials.expiry_date) 
          : new Date(Date.now() + 3600 * 1000);
        
        await db.update(gmailTokens)
          .set({
            accessToken: credentials.access_token,
            expiresAt: newExpiresAt,
            updatedAt: new Date(),
          })
          .where(eq(gmailTokens.id, tokenRecord.id));
        
        oauth2Client.setCredentials({
          access_token: credentials.access_token
        });
        
        console.log(`[Gmail Client] Token refreshed for ${email}`);
      } catch (error) {
        console.error(`[Gmail Client] Error refreshing token for ${email}:`, error);
        return { client: null, error: `Token expired for ${email}, re-authorization needed` };
      }
    }
    
    const gmailClient = google.gmail({ version: 'v1', auth: oauth2Client });
    return { client: gmailClient };
  } catch (error) {
    console.error(`[Gmail Client] Error getting client for ${email}:`, error);
    return { client: null, error: String(error) };
  }
}

// Gmail connection status type
export type GmailConnectionStatus = 'connected' | 'expired' | 'not_connected';

export interface GmailConnectionResult {
  status: GmailConnectionStatus;
  hasToken: boolean;
  isValid: boolean;
  email?: string;
  emails?: string[]; // All connected Gmail emails for the organization
  tokenCount?: number;
}

// Check if organization has connected Gmail and if token is valid
// SIMPLIFIED: Check tokenStatus field instead of trying to refresh expired access tokens
// The tokenStatus is maintained by the pool system and email sending logic
export async function checkGmailConnectionStatus(organizationId?: number | null): Promise<GmailConnectionResult> {
  let allOrgTokens: typeof gmailTokens.$inferSelect[] = [];
  
  // Check for organization-specific tokens
  if (organizationId !== undefined && organizationId !== null) {
    allOrgTokens = await db.query.gmailTokens.findMany({
      where: eq(gmailTokens.organizationId, organizationId)
    });
  }
  
  // Check for fallback/shared token if no org tokens found
  if (allOrgTokens.length === 0) {
    const allTokens = await db.query.gmailTokens.findMany();
    const sharedToken = allTokens.find(t => t.organizationId === null);
    if (sharedToken) {
      allOrgTokens = [sharedToken];
    }
  }
  
  // Collect all emails from tokens
  const emails = allOrgTokens
    .map(t => t.email)
    .filter((e): e is string => e !== null && e !== undefined);
  
  // No token exists
  if (allOrgTokens.length === 0) {
    return {
      status: 'not_connected',
      hasToken: false,
      isValid: false,
      emails: [],
      tokenCount: 0
    };
  }
  
  // Check if ANY token has 'active' status - if so, we're connected
  // tokenStatus is maintained by the pool system (active/invalid/expired)
  const hasActiveToken = allOrgTokens.some(t => t.tokenStatus === 'active' || !t.tokenStatus);
  const hasInvalidToken = allOrgTokens.some(t => t.tokenStatus === 'invalid' || t.tokenStatus === 'expired');
  
  // Get primary email for display (first active token, or first token)
  const primaryToken = allOrgTokens.find(t => t.tokenStatus === 'active' || !t.tokenStatus) || allOrgTokens[0];
  
  if (hasActiveToken) {
    return {
      status: 'connected',
      hasToken: true,
      isValid: true,
      email: primaryToken?.email || undefined,
      emails,
      tokenCount: allOrgTokens.length
    };
  }
  
  // All tokens are invalid/expired
  return {
    status: 'expired',
    hasToken: true,
    isValid: false,
    email: primaryToken?.email || undefined,
    emails,
    tokenCount: allOrgTokens.length
  };
}

// Legacy function for backwards compatibility
export async function isGmailConnected(organizationId?: number | null): Promise<boolean> {
  const result = await checkGmailConnectionStatus(organizationId);
  return result.status === 'connected';
}

// ==========================================
// AUTO-DISPATCH ROTATION POOL FUNCTIONS
// ==========================================

export interface PoolTokenResult {
  tokenId: number;
  email: string;
  accessToken: string;
  dailySentCount: number;
}

// Get next available token from auto-dispatch rotation pool
// Selects token with lowest dailySentCount that is under the limit
export async function getRotationPoolToken(
  organizationId: number,
  poolDailyLimit: number = 450
): Promise<PoolTokenResult | null> {
  // Get all pool tokens for this organization
  const poolTokens = await db.query.gmailTokens.findMany({
    where: and(
      eq(gmailTokens.organizationId, organizationId),
      eq(gmailTokens.isAutoDispatchPool, true)
    ),
    orderBy: (tokens, { asc }) => [asc(tokens.dailySentCount)]
  });

  if (poolTokens.length === 0) {
    console.log(`[Gmail Pool] No pool tokens found for org ${organizationId}`);
    return null;
  }

  // Reset daily counts if needed (past midnight)
  const now = new Date();
  for (const token of poolTokens) {
    if (token.dailySentResetAt) {
      const resetDate = new Date(token.dailySentResetAt);
      if (resetDate.toDateString() !== now.toDateString()) {
        await db.update(gmailTokens)
          .set({
            dailySentCount: 0,
            dailySentResetAt: now,
            updatedAt: now
          })
          .where(eq(gmailTokens.id, token.id));
        token.dailySentCount = 0;
      }
    }
  }

  // Find first token under limit with valid status
  for (const token of poolTokens) {
    // Skip disabled, invalid, or expired tokens - they should not be used for sending
    if (token.tokenStatus !== 'active') {
      console.log(`[Gmail Pool] Skipping ${token.email} - status: ${token.tokenStatus} (not active)`);
      continue;
    }

    if ((token.dailySentCount || 0) >= poolDailyLimit) {
      console.log(`[Gmail Pool] Skipping ${token.email} - limit reached (${token.dailySentCount}/${poolDailyLimit})`);
      continue;
    }

    // Try to refresh token if needed
    const accessToken = await tryRefreshToken(token);
    if (!accessToken) {
      console.log(`[Gmail Pool] Token refresh failed for ${token.email}, marking as invalid`);
      await db.update(gmailTokens)
        .set({
          tokenStatus: 'invalid',
          lastError: 'Token refresh failed',
          updatedAt: new Date()
        })
        .where(eq(gmailTokens.id, token.id));
      continue;
    }

    console.log(`[Gmail Pool] Selected ${token.email} (${token.dailySentCount || 0}/${poolDailyLimit})`);
    return {
      tokenId: token.id,
      email: token.email!,
      accessToken,
      dailySentCount: token.dailySentCount || 0
    };
  }

  console.log(`[Gmail Pool] All pool tokens exhausted for org ${organizationId}`);
  return null;
}

// Increment sent count for a pool token after successful send
export async function incrementPoolTokenSentCount(tokenId: number): Promise<void> {
  const now = new Date();
  const token = await db.query.gmailTokens.findFirst({
    where: eq(gmailTokens.id, tokenId)
  });

  if (!token) return;

  let newCount = (token.dailySentCount || 0) + 1;
  let resetAt = token.dailySentResetAt;

  // Reset if different day
  if (resetAt) {
    const resetDate = new Date(resetAt);
    if (resetDate.toDateString() !== now.toDateString()) {
      newCount = 1;
      resetAt = now;
    }
  } else {
    resetAt = now;
  }

  await db.update(gmailTokens)
    .set({
      dailySentCount: newCount,
      dailySentResetAt: resetAt,
      updatedAt: now
    })
    .where(eq(gmailTokens.id, tokenId));

  console.log(`[Gmail Pool] Updated ${token.email} count: ${newCount}`);
}

// Mark token as invalid (e.g., after 401 error)
export async function markPoolTokenInvalid(tokenId: number, error: string): Promise<void> {
  await db.update(gmailTokens)
    .set({
      tokenStatus: 'invalid',
      lastError: error,
      updatedAt: new Date()
    })
    .where(eq(gmailTokens.id, tokenId));
  console.log(`[Gmail Pool] Token ${tokenId} marked as invalid: ${error}`);
}

// Get pool status for an organization
export async function getPoolStatus(organizationId: number): Promise<{
  totalTokens: number;
  activeTokens: number;
  invalidTokens: number;
  totalSentToday: number;
  totalCapacity: number;
  tokens: Array<{
    id: number;
    email: string;
    status: string;
    dailySentCount: number;
    lastError: string | null;
  }>;
}> {
  const poolTokens = await db.query.gmailTokens.findMany({
    where: and(
      eq(gmailTokens.organizationId, organizationId),
      eq(gmailTokens.isAutoDispatchPool, true)
    )
  });

  const activeTokens = poolTokens.filter(t => t.tokenStatus === 'active');
  const invalidTokens = poolTokens.filter(t => t.tokenStatus === 'invalid' || t.tokenStatus === 'expired');
  const totalSentToday = poolTokens.reduce((sum, t) => sum + (t.dailySentCount || 0), 0);

  return {
    totalTokens: poolTokens.length,
    activeTokens: activeTokens.length,
    invalidTokens: invalidTokens.length,
    totalSentToday,
    totalCapacity: activeTokens.length * 450,
    tokens: poolTokens.map(t => ({
      id: t.id,
      email: t.email || 'unknown',
      status: t.tokenStatus || 'active',
      dailySentCount: t.dailySentCount || 0,
      lastError: t.lastError
    }))
  };
}

// Get Primary Reply email for organization (for Reply-To header in pool emails)
export async function getPrimaryReplyEmail(organizationId: number): Promise<string | null> {
  const primaryToken = await db.query.gmailTokens.findFirst({
    where: and(
      eq(gmailTokens.organizationId, organizationId),
      eq(gmailTokens.isPrimaryReplyEmail, true)
    )
  });

  if (primaryToken?.email) {
    console.log(`[Gmail Pool] Primary Reply email for org ${organizationId}: ${primaryToken.email}`);
    return primaryToken.email;
  }

  console.log(`[Gmail Pool] No Primary Reply email set for org ${organizationId}`);
  return null;
}

// Get Gmail client for rotation pool (for auto-dispatch)
export async function getGmailClientFromPool(
  organizationId: number,
  poolDailyLimit: number = 450
): Promise<{ client: ReturnType<typeof google.gmail>; tokenId: number; email: string } | null> {
  const poolToken = await getRotationPoolToken(organizationId, poolDailyLimit);
  
  if (!poolToken) {
    return null;
  }

  const oauth2Client = new google.auth.OAuth2();
  oauth2Client.setCredentials({
    access_token: poolToken.accessToken
  });

  return {
    client: google.gmail({ version: 'v1', auth: oauth2Client }),
    tokenId: poolToken.tokenId,
    email: poolToken.email
  };
}
