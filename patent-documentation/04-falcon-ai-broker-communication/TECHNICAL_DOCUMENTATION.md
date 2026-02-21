# Falcon AI Broker Communication System - Technical Documentation

**System ID:** FALCON_AI_04  
**Version:** 1.0  
**Date:** December 1, 2024

---

## Overview

Falcon AI Broker Communication System - это комплексная система коммуникации с freight brokers через Gmail API, включающая OAuth2 authentication, smart sender selection, automatic email generation, и complete message tracking.

---

## Core Innovation: Smart Sender Selection (3-Tier Fallback)

```
Dispatcher creates bid
       │
       ▼
┌──────────────────────────────────────────┐
│ TIER 1: Dispatcher Personal Email        │
│ • Check if dispatcher has Gmail auth     │
│ • Verify token not expired               │
│ • Send from dispatcher@company.com       │
└────────────┬─────────────────────────────┘
             │ (if failed)
             ▼
┌──────────────────────────────────────────┐
│ TIER 2: Organization Default Email       │
│ • Check org Gmail configuration          │
│ • Verify org token valid                 │
│ • Send from org@company.com              │
└────────────┬─────────────────────────────┘
             │ (if failed)
             ▼
┌──────────────────────────────────────────┐
│ TIER 3: System Fallback Email            │
│ • Use system-level Gmail account         │
│ • Send from noreply@falcontms.ai         │
└──────────────────────────────────────────┘
```

**Benefits:**
- ✅ Personalized emails from individual dispatchers (higher trust)
- ✅ Automatic fallback prevents send failures
- ✅ Organization-level branding maintained
- ✅ Complete audit trail для compliance

---

## Architecture

```
┌─────────────────────────────────────────────────────┐
│            BROKER COMMUNICATION FLOW                 │
├─────────────────────────────────────────────────────┤
│                                                      │
│  1. OAuth2 Authentication (per organization)        │
│     ↓                                                │
│  ┌────────────────────────────────────────┐         │
│  │ GET /api/gmail/auth?organizationId=1   │         │
│  │ → Redirects to Google OAuth consent    │         │
│  └────────────┬───────────────────────────┘         │
│               ↓                                      │
│  ┌────────────────────────────────────────┐         │
│  │ GET /api/gmail/callback?code=xxx       │         │
│  │ → Exchanges code for tokens            │         │
│  │ → Stores in PostgreSQL (encrypted)     │         │
│  └────────────┬───────────────────────────┘         │
│               ↓                                      │
│                                                      │
│  2. Email Sending Workflow                          │
│     ↓                                                │
│  ┌────────────────────────────────────────┐         │
│  │ sendEmailViaBroker(bid, customNotes)   │         │
│  │ → Smart sender selection (3-tier)      │         │
│  │ → Generate email from template         │         │
│  │ → Send via Gmail API                   │         │
│  │ → Track in broker_messages table       │         │
│  └────────────┬───────────────────────────┘         │
│               ↓                                      │
│                                                      │
│  3. Message Tracking                                │
│     ↓                                                │
│  ┌────────────────────────────────────────┐         │
│  │ broker_messages table                  │         │
│  │ • message_id (Gmail thread ID)         │         │
│  │ • direction (outgoing/incoming)        │         │
│  │ • from_email                           │         │
│  │ • to_email                             │         │
│  │ • subject, body                        │         │
│  │ • organization_id (multi-tenant)       │         │
│  └────────────────────────────────────────┘         │
│                                                      │
└─────────────────────────────────────────────────────┘
```

---

## Core Components

### 1. Gmail OAuth2 Client

**Configuration:**

```typescript
const oauth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  `${baseUrl}/api/gmail/callback`
);

const authUrl = oauth2Client.generateAuthUrl({
  access_type: 'offline',
  scope: [
    'https://www.googleapis.com/auth/gmail.readonly',
    'https://www.googleapis.com/auth/gmail.send',
    'https://www.googleapis.com/auth/gmail.modify'
  ],
  prompt: 'consent'
});
```

**Token Storage:**

```typescript
interface GmailTokens {
  organizationId: number;
  userId: number;
  accessToken: string;
  refreshToken: string;
  expiryDate: number;
  scope: string;
  email: string;  // Gmail account email
  createdAt: Date;
  updatedAt: Date;
}
```

**Token Refresh:**

```typescript
async function getValidToken(orgId: number) {
  const stored = await loadTokenFromDB(orgId);
  
  if (!stored) {
    throw new Error('No Gmail auth - please authenticate');
  }
  
  oauth2Client.setCredentials({
    access_token: stored.accessToken,
    refresh_token: stored.refreshToken,
    expiry_date: stored.expiryDate
  });
  
  // Auto-refresh if expired
  if (Date.now() >= stored.expiryDate) {
    const { credentials } = await oauth2Client.refreshAccessToken();
    await updateTokenInDB(orgId, credentials);
  }
  
  return oauth2Client;
}
```

---

### 2. Smart Sender Selection

**Implementation:**

```typescript
async function selectSender(
  userId: number,
  organizationId: number
): Promise<string> {
  // TIER 1: Dispatcher personal email
  const dispatcherGmail = await getDispatcherGmail(userId);
  if (dispatcherGmail?.isValid) {
    console.log('[Smart Sender] Using dispatcher email:', dispatcherGmail.email);
    return dispatcherGmail.email;
  }
  
  // TIER 2: Organization default email
  const orgGmail = await getOrganizationGmail(organizationId);
  if (orgGmail?.isValid) {
    console.log('[Smart Sender] Using organization email:', orgGmail.email);
    return orgGmail.email;
  }
  
  // TIER 3: System fallback
  const fallback = process.env.SYSTEM_FALLBACK_EMAIL;
  console.log('[Smart Sender] Using system fallback:', fallback);
  return fallback;
}
```

---

### 3. Bid Email Generation

**Email Template:**

```typescript
const emailBody = `
Dear ${brokerName},

We are pleased to submit our bid for the following shipment:

ROUTE DETAILS:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Origin:       ${pickupCity}, ${pickupState}
Destination:  ${deliveryCity}, ${deliveryState}
Distance:     ${distance} miles
Deadhead:     ${deadheadMiles} miles

CARGO DETAILS:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Type:         ${cargoType}
Weight:       ${weight} lbs
Special:      ${specialRequirements || 'None'}

OUR BID:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Price:        $${bidPrice}
Vehicle:      ${vehicleMake} ${vehicleModel} (${vehicleYear})
Driver:       ${driverName}
ETA Pickup:   ${estimatedPickupTime}

${customNotes ? `NOTES:\n${customNotes}\n\n` : ''}

Please confirm if you would like to proceed with this booking.

Best regards,
${senderName}
${organizationName}
${contactPhone}
${contactEmail}
`;
```

**Gmail API Send:**

```typescript
const raw = [
  `From: ${senderEmail}`,
  `To: ${brokerEmail}`,
  `Subject: Bid for ${pickupCity} → ${deliveryCity}`,
  `In-Reply-To: ${originalMessageId}`,  // Threading support
  `Content-Type: text/plain; charset=utf-8`,
  '',
  emailBody
].join('\r\n');

const encodedMessage = Buffer.from(raw)
  .toString('base64')
  .replace(/\+/g, '-')
  .replace(/\//g, '_')
  .replace(/=+$/, '');

await gmail.users.messages.send({
  userId: 'me',
  requestBody: {
    raw: encodedMessage,
    threadId: originalThreadId  // Keeps conversation together
  }
});
```

---

### 4. Message History Tracking

**Database Schema:**

```sql
CREATE TABLE broker_messages (
  id SERIAL PRIMARY KEY,
  organization_id INTEGER NOT NULL,
  offer_id INTEGER REFERENCES offers(id),
  bid_id INTEGER REFERENCES bids(id),
  message_id VARCHAR(255),  -- Gmail message ID
  thread_id VARCHAR(255),   -- Gmail thread ID
  direction VARCHAR(20) NOT NULL,  -- 'outgoing' | 'incoming'
  from_email VARCHAR(255) NOT NULL,
  to_email VARCHAR(255) NOT NULL,
  subject TEXT,
  body TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_broker_msg_org ON broker_messages(organization_id);
CREATE INDEX idx_broker_msg_offer ON broker_messages(offer_id);
CREATE INDEX idx_broker_msg_thread ON broker_messages(thread_id);
```

**Tracking Outgoing Email:**

```typescript
async function trackSentEmail(params: {
  organizationId: number;
  offerId: number;
  bidId: number;
  messageId: string;
  threadId: string;
  fromEmail: string;
  toEmail: string;
  subject: string;
  body: string;
}) {
  await db.insert(brokerMessages).values({
    organizationId: params.organizationId,
    offerId: params.offerId,
    bidId: params.bidId,
    messageId: params.messageId,
    threadId: params.threadId,
    direction: 'outgoing',
    fromEmail: params.fromEmail,
    toEmail: params.toEmail,
    subject: params.subject,
    body: params.body
  });
}
```

---

## Performance & Limits

### Gmail API Quotas

| Metric | Limit |
|--------|-------|
| Send quota (per day) | 500 emails |
| API requests (per second) | 250 |
| Batch size | 100 emails |

### Email Sending Performance

| Metric | Value |
|--------|-------|
| Email generation | 5-10ms |
| Gmail API send | 300-700ms |
| Database tracking | 10-20ms |
| Total time | ~500ms |

---

## Security

### Token Protection

- ✅ **Encrypted storage** в PostgreSQL
- ✅ **Automatic token refresh** before expiry
- ✅ **Scope limitation** (только read + send)
- ✅ **Per-organization isolation**

### Access Control

```typescript
// Only dispatchers can send emails
if (!['admin', 'full', 'dispatcher'].includes(user.role)) {
  throw new Error('Insufficient permissions');
}

// Organization-level isolation
if (user.organizationId !== bid.organizationId) {
  throw new Error('Access denied');
}
```

---

**Document Version:** 1.0  
**Last Updated:** December 1, 2024  
**Copyright © 2024 FalconAI L.L.C-FZ - All Rights Reserved**
