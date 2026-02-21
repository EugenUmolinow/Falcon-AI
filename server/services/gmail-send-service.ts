import { getGmailClient, getPrimaryReplyEmail, incrementPoolTokenSentCount, getRotationPoolToken } from './gmail-client';
import { google } from 'googleapis';
import { and } from 'drizzle-orm';
import { db } from '../db';
import { brokerMessages, organizations, dispatchSettings, gmailTokens, users, vehicles } from '../../shared/schema';
import { eq } from 'drizzle-orm';
import { replaceTemplateVariables } from '../utils/template-variables';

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
  usePoolRotation?: boolean; // true = use pool rotation (auto-dispatch), false = use dispatcher's personal email (manual)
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
  sentFromEmail?: string; // Email address used for sending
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
      usePoolRotation = false, // Default: use dispatcher's personal email (manual sends)
      attachments,
    } = params;

    // Email source selection:
    // - usePoolRotation=true (auto-dispatch): Use rotation pool for load balancing
    // - usePoolRotation=false (manual/default): Use dispatcher's personal Gmail token
    let fromEmail = 'noreply@example.com'; // Fallback
    let gmail: any = null;
    let poolTokenId: number | null = null;
    
    if (usePoolRotation && organizationId) {
      // AUTO-DISPATCH MODE: Use rotation pool for organization emails
      const poolToken = await getRotationPoolToken(organizationId, 450);
      
      if (poolToken) {
        fromEmail = poolToken.email;
        poolTokenId = poolToken.tokenId;
        console.log(`[Gmail Send] ✓ Pool rotation: ${fromEmail} (${poolToken.dailySentCount}/450)`);
        
        const oauth2Client = new google.auth.OAuth2();
        oauth2Client.setCredentials({ access_token: poolToken.accessToken });
        gmail = google.gmail({ version: 'v1', auth: oauth2Client });
      } else {
        console.error(`[Gmail Send] ❌ Pool EXHAUSTED for org ${organizationId}`);
        return {
          success: false,
          messageId: null,
          brokerMessageId: null,
          sentFromEmail: undefined,
          error: 'Email pool exhausted - all accounts have reached their daily sending limit (450/day).',
        };
      }
    } else if (userId) {
      // MANUAL MODE: Use dispatcher's personal Gmail token
      const userToken = await db.query.gmailTokens.findFirst({
        where: eq(gmailTokens.userId, userId)
      });
      
      if (userToken && userToken.email) {
        fromEmail = userToken.email;
        console.log(`[Gmail Send] ✓ Dispatcher email: ${fromEmail} (userId: ${userId})`);
        gmail = await getGmailClient(organizationId, userId);
      } else {
        // Fallback to pool if dispatcher has no personal token
        console.log(`[Gmail Send] Dispatcher ${userId} has no Gmail token, falling back to pool`);
        if (organizationId) {
          const poolToken = await getRotationPoolToken(organizationId, 450);
          if (poolToken) {
            fromEmail = poolToken.email;
            poolTokenId = poolToken.tokenId;
            console.log(`[Gmail Send] ✓ Fallback to pool: ${fromEmail}`);
            const oauth2Client = new google.auth.OAuth2();
            oauth2Client.setCredentials({ access_token: poolToken.accessToken });
            gmail = google.gmail({ version: 'v1', auth: oauth2Client });
          } else {
            return {
              success: false,
              messageId: null,
              brokerMessageId: null,
              sentFromEmail: undefined,
              error: 'No Gmail token available for this dispatcher and pool is exhausted.',
            };
          }
        } else {
          return {
            success: false,
            messageId: null,
            brokerMessageId: null,
            sentFromEmail: undefined,
            error: 'No Gmail token available for this dispatcher.',
          };
        }
      }
    } else {
      console.error(`[Gmail Send] ❌ No userId provided - cannot send email`);
      return {
        success: false,
        messageId: null,
        brokerMessageId: null,
        sentFromEmail: undefined,
        error: 'No user specified for email sending.',
      };
    }

    // Get Primary Reply email for Reply-To header (for pool rotation emails)
    let replyToEmail: string | null = null;
    if (organizationId) {
      replyToEmail = await getPrimaryReplyEmail(organizationId);
      if (replyToEmail) {
        console.log(`[Gmail Send] Will use Reply-To header: ${replyToEmail}`);
      }
    }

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

      // Add Reply-To header for pool rotation (responses go to Primary Reply email)
      if (replyToEmail && replyToEmail !== fromEmail) {
        messageParts.push(`Reply-To: ${replyToEmail}`);
        console.log(`[Gmail Send] Added Reply-To header: ${replyToEmail}`);
      }

      // Add In-Reply-To header for threading if provided
      // RFC 5322 requires angle brackets around Message-ID: <message-id@domain>
      if (inReplyTo) {
        const formattedReplyTo = inReplyTo.startsWith('<') ? inReplyTo : `<${inReplyTo}>`;
        messageParts.push(`In-Reply-To: ${formattedReplyTo}`);
        messageParts.push(`References: ${formattedReplyTo}`);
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

      // Add Reply-To header for pool rotation (responses go to Primary Reply email)
      if (replyToEmail && replyToEmail !== fromEmail) {
        messageParts.push(`Reply-To: ${replyToEmail}`);
        console.log(`[Gmail Send] Added Reply-To header: ${replyToEmail}`);
      }

      // Add In-Reply-To header for threading if provided
      // RFC 5322 requires angle brackets around Message-ID: <message-id@domain>
      if (inReplyTo) {
        const formattedReplyTo = inReplyTo.startsWith('<') ? inReplyTo : `<${inReplyTo}>`;
        messageParts.push(`In-Reply-To: ${formattedReplyTo}`);
        messageParts.push(`References: ${formattedReplyTo}`);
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

    // Increment sent count for pool token tracking
    if (poolTokenId) {
      // We already have the pool token ID from rotation selection
      await incrementPoolTokenSentCount(poolTokenId);
      console.log(`[Gmail Send] Incremented pool token ${poolTokenId} sent count`);
    } else if (organizationId && fromEmail) {
      // Fallback: find token by email
      const senderToken = await db.query.gmailTokens.findFirst({
        where: and(
          eq(gmailTokens.organizationId, organizationId),
          eq(gmailTokens.email, fromEmail)
        )
      });
      if (senderToken) {
        await incrementPoolTokenSentCount(senderToken.id);
      }
    }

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
      sentFromEmail: fromEmail,
    };
  } catch (error: any) {
    console.error('[Gmail Send] Error sending email:', error);
    return {
      success: false,
      messageId: null,
      brokerMessageId: null,
      sentFromEmail: undefined,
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
  brokerReplyToEmail?: string | null; // Reply-To email for threading (priority over brokerEmail)
  brokerName?: string;
  offerDetails: {
    pickupCity: string;
    pickupState: string;
    deliveryCity: string;
    deliveryState: string;
    cargoDescription?: string;
    distanceMiles?: number;
    pickupLat?: number;
    pickupLng?: number;
    originalSubject?: string | null; // Original email subject for Gmail threading
    orderNumber?: string | null; // Broker's load/order number (e.g., "221545" from "Bid on Order #221545")
    weight?: number | null; // Cargo weight in lbs
    equipment?: string | null; // Equipment/vehicle type required
    dims?: string | null; // Cargo dimensions (e.g., "48x40x48 in")
  };
  bidDetails: {
    brokerPrice: number;
    vehicleType?: string;
    assignedVehicleId?: number;
    customBodyText?: string; // Editable content block (MC#, ETA, DIMS, Truck Out)
  };
  inReplyTo?: string | null; // For threading with original offer email
  useStyledTemplate?: boolean; // Use auto-dispatch style template (default true for manual bids)
}): Promise<SendEmailResult> {
  const {
    userId,
    organizationId,
    bidId,
    brokerId,
    brokerEmail,
    brokerReplyToEmail,
    brokerName,
    offerDetails,
    bidDetails,
    inReplyTo,
    useStyledTemplate = true, // Default to styled template for manual bids
  } = params;

  // Load organization data for MC Number
  let mcNumber = '';
  if (organizationId) {
    const org = await db.query.organizations.findFirst({
      where: eq(organizations.id, organizationId)
    });
    mcNumber = org?.mcNumber || '';
  }

  // Load vehicle info and calculate truck-to-pickup distance
  let truckDistanceMiles: number | undefined;
  let vehicleInfo = 'N/A';
  
  if (bidDetails.assignedVehicleId) {
    const vehicle = await db.query.vehicles.findFirst({
      where: eq(vehicles.id, bidDetails.assignedVehicleId)
    });
    
    if (vehicle) {
      // Build vehicle description
      const make = vehicle.make || '';
      const model = vehicle.model || '';
      vehicleInfo = `${make} ${model}`.trim() || 'Vehicle';
      
      // Calculate distance if GPS available
      if (vehicle.lat && vehicle.lng && offerDetails.pickupLat && offerDetails.pickupLng) {
        // Haversine formula to calculate distance
        const R = 3959; // Earth radius in miles
        const dLat = (offerDetails.pickupLat - vehicle.lat) * Math.PI / 180;
        const dLng = (offerDetails.pickupLng - vehicle.lng) * Math.PI / 180;
        const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
                  Math.cos(vehicle.lat * Math.PI / 180) * Math.cos(offerDetails.pickupLat * Math.PI / 180) *
                  Math.sin(dLng/2) * Math.sin(dLng/2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
        truckDistanceMiles = R * c;
      }
    }
  }

  // Calculate ETA based on route distance
  let eta = '';
  if (offerDetails.distanceMiles) {
    const hours = offerDetails.distanceMiles / 50; // Average 50 mph with rest stops
    if (hours < 1) {
      eta = `${Math.ceil(hours * 60)} minutes`;
    } else if (hours < 24) {
      eta = `${Math.ceil(hours)} hours`;
    } else {
      const days = Math.ceil(hours / 24);
      eta = `${days} ${days === 1 ? 'day' : 'days'}`;
    }
  }

  // Load dispatcher's personal email signature from users table
  let dispatcherSignature = "";
  if (userId) {
    const dispatcher = await db.query.users.findFirst({
      where: eq(users.id, userId)
    });
    if (dispatcher?.emailSignature) {
      dispatcherSignature = dispatcher.emailSignature;
    }
  }

  // Load organization-specific email signature from dispatch settings
  let orgSignature = "<p>Best regards,<br>Falcon AI TMS Team</p>"; // Default fallback
  if (organizationId) {
    const settings = await db.query.dispatchSettings.findFirst({
      where: eq(dispatchSettings.organizationId, organizationId)
    });
    if (settings?.emailSignature) {
      // Use HTML signature directly (already in rich text format)
      // Replace template variables with actual values
      orgSignature = replaceTemplateVariables(settings.emailSignature, {
        brokerPrice: bidDetails.brokerPrice,
        dims: offerDetails.distanceMiles?.toString(),
        miles: truckDistanceMiles?.toFixed(1),
        eta: eta,
        mc: mcNumber,
        vehicleInfo: vehicleInfo, // Vehicle Make/Model
      });
    }
  }

  // Combine dispatcher personal signature + organization signature
  const emailSignature = dispatcherSignature 
    ? `<div style="margin-bottom: 15px; white-space: pre-wrap;">${dispatcherSignature}</div>${orgSignature}`
    : orgSignature;

  // Use original subject from broker's email for proper Gmail threading
  // If originalSubject exists, use "Re: {originalSubject}" to keep conversation in same thread
  // Otherwise, generate a new subject based on route
  let subject: string;
  if (offerDetails.originalSubject) {
    // Strip existing "Re:" prefix if present, then add fresh one
    const cleanSubject = offerDetails.originalSubject.replace(/^(Re:\s*)+/i, '').trim();
    subject = `Re: ${cleanSubject}`;
    console.log(`[Send Bid Email] Using original subject for threading: "${subject}"`);
  } else {
    // Fallback: generate new subject for manual offers
    subject = `Load: ${offerDetails.pickupCity}, ${offerDetails.pickupState} → ${offerDetails.deliveryCity}, ${offerDetails.deliveryState}`;
    console.log(`[Send Bid Email] Generated new subject: "${subject}"`);
  }

  // Get organization company info for footer
  let companyName = 'Falcon AI TMS';
  let companyPhone = '';
  let companyLocation = '';
  if (organizationId) {
    const org = await db.query.organizations.findFirst({
      where: eq(organizations.id, organizationId)
    });
    if (org) {
      companyName = org.name || companyName;
      companyPhone = org.phones?.[0] || '';
      const city = org.city || '';
      const state = org.state || '';
      companyLocation = city && state ? `${city}, ${state}` : '';
    }
  }

  // Get vehicle dimensions from vehicle (size only, no vehicle type)
  let vehicleDims: string | null = null;
  if (bidDetails.assignedVehicleId) {
    const vehicle = await db.query.vehicles.findFirst({
      where: eq(vehicles.id, bidDetails.assignedVehicleId)
    });
    if (vehicle) {
      // Format: "172x55x71" (dimensions only, no vehicle type)
      vehicleDims = vehicle.size || null;
    }
  }

  // Calculate truck ETA based on deadhead distance
  const etaMinutes = truckDistanceMiles ? Math.round((truckDistanceMiles / 50) * 60) : 0;
  const truckEtaDisplay = etaMinutes >= 60 
    ? `${Math.floor(etaMinutes / 60)}h ${etaMinutes % 60}m`
    : `${etaMinutes}m`;

  let body: string;

  if (useStyledTemplate) {
    // Build styled template matching auto-dispatch format
    // Use customBodyText if provided, otherwise generate default content
    const customContent = bidDetails.customBodyText?.trim();
    
    // Build the Load Details section (editable part)
    // Order: MC# -> miles out -> dims -> ETA
    const loadDetailsContent = customContent || `MC# ${mcNumber || 'N/A'}
Truck is ${truckDistanceMiles ? Math.round(truckDistanceMiles) : 'N/A'} miles out${vehicleDims ? `\nDims: ${vehicleDims}` : ''}
ETA is ${truckEtaDisplay} (per Google Maps)`;


    body = `
      <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.15);">
        
        <!-- Header -->
        <div style="background: linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%); padding: 12px 20px; text-align: center;">
          <span style="color: #fff; font-size: 14px; font-weight: 600; letter-spacing: 1px;">
            🚀 LIVE TRUCK • QUICK RESPONSE
          </span>
        </div>
        
        <!-- Price Section -->
        <div style="background: #0f172a; padding: 30px 20px; text-align: center;">
          <div style="color: #94a3b8; font-size: 12px; text-transform: uppercase; letter-spacing: 2px; margin-bottom: 8px;">RATE</div>
          <div style="color: #fff; font-size: 48px; font-weight: 700;">$${Math.round(bidDetails.brokerPrice)}</div>
          <div style="color: #94a3b8; font-size: 14px; margin-top: 8px;">or your best offer</div>
        </div>
        
        <!-- Load Details Section (editable content) -->
        <div style="background: #fff; padding: 24px 20px; white-space: pre-line; line-height: 1.8;">
          ${loadDetailsContent.split('\n').map(line => {
            const parts = line.split(':');
            if (parts.length >= 2) {
              const label = parts[0].trim();
              const value = parts.slice(1).join(':').trim();
              return `<div style="margin-bottom: 8px;"><span style="color: #64748b;">${label}:</span> <strong style="color: #1e293b;">${value}</strong></div>`;
            }
            return `<div style="margin-bottom: 8px; color: #1e293b;">${line}</div>`;
          }).join('')}
        </div>
        
        <!-- Urgency Banner -->
        <div style="background: #fef2f2; padding: 12px 20px; text-align: center; border-top: 1px solid #fecaca; border-bottom: 1px solid #fecaca;">
          <span style="color: #dc2626; font-size: 13px; font-weight: 600;">⏱ BID VALID — 15 MINUTES ONLY</span>
        </div>
        
        <!-- Footer with Company Info -->
        <div style="background: #eff6ff; padding: 20px; text-align: center;">
          <div style="font-weight: 700; color: #1e40af; font-size: 16px; margin-bottom: 4px;">${companyName}</div>
          ${companyLocation ? `<div style="color: #64748b; font-size: 13px; margin-bottom: 4px;">${companyLocation}</div>` : ''}
          ${companyPhone ? `<div style="color: #64748b; font-size: 13px;">📞 ${companyPhone}</div>` : ''}
        </div>
        
        <!-- Email Signature -->
        <div style="padding: 20px; border-top: 1px solid #e2e8f0;">
          ${emailSignature}
        </div>
        
      </div>
    `.trim();
  } else {
    // Legacy plain text template
    let defaultMessage = `We can cover your load from ${offerDetails.pickupCity}, ${offerDetails.pickupState} to ${offerDetails.deliveryCity}, ${offerDetails.deliveryState}.`;
    if (offerDetails.orderNumber) {
      defaultMessage = `We can cover your load #${offerDetails.orderNumber} from ${offerDetails.pickupCity}, ${offerDetails.pickupState} to ${offerDetails.deliveryCity}, ${offerDetails.deliveryState}.`;
    }
    const notesContent = defaultMessage;

    const loadDetailsSection = `
      <div style="background-color: #f8f9fa; border: 1px solid #e9ecef; border-radius: 6px; padding: 15px; margin: 15px 0;">
        <div style="font-weight: bold; color: #1a365d; margin-bottom: 10px; font-size: 14px;">Load Details:</div>
        <table style="width: 100%; font-size: 13px; color: #333;">
          ${offerDetails.orderNumber ? `<tr><td style="padding: 3px 0; color: #666;">Load ID:</td><td style="padding: 3px 0; font-weight: 500;">${offerDetails.orderNumber}</td></tr>` : ''}
          <tr><td style="padding: 3px 0; color: #666;">Pickup:</td><td style="padding: 3px 0;">${offerDetails.pickupCity}, ${offerDetails.pickupState}</td></tr>
          <tr><td style="padding: 3px 0; color: #666;">Delivery:</td><td style="padding: 3px 0;">${offerDetails.deliveryCity}, ${offerDetails.deliveryState}</td></tr>
          <tr><td style="padding: 3px 0; color: #666;">Distance:</td><td style="padding: 3px 0;">${offerDetails.distanceMiles ? Math.round(offerDetails.distanceMiles) : 'N/A'} miles</td></tr>
          <tr><td style="padding: 3px 0; color: #666;">Equipment:</td><td style="padding: 3px 0;">${offerDetails.equipment || bidDetails.vehicleType || 'N/A'}</td></tr>
          <tr><td style="padding: 3px 0; color: #666;">Weight:</td><td style="padding: 3px 0;">${offerDetails.weight ? `${offerDetails.weight.toLocaleString()} lbs` : 'N/A'}</td></tr>
          ${offerDetails.dims ? `<tr><td style="padding: 3px 0; color: #666;">Dims:</td><td style="padding: 3px 0;">${offerDetails.dims}</td></tr>` : ''}
          <tr><td style="padding: 3px 0; color: #666;">MC#:</td><td style="padding: 3px 0;">${mcNumber || 'N/A'}</td></tr>
        </table>
      </div>
    `;

    body = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; color: #333; line-height: 1.6; }
    .container { max-width: 600px; margin: 0 auto; }
    .notes-content { white-space: pre-wrap; margin-bottom: 20px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="notes-content">${notesContent}</div>
    
    ${loadDetailsSection}
    
    <hr style="border: none; border-top: 1px solid #ccc; margin: 20px 0;">
    
    ${emailSignature}
  </div>
</body>
</html>
    `.trim();
  }

  // Use Reply-To email if available (for proper threading), fallback to broker email
  const recipientEmail = brokerReplyToEmail || brokerEmail;
  console.log(`[Send Bid Email] Recipient: ${recipientEmail} ${brokerReplyToEmail ? '(Reply-To)' : '(Broker Email)'}`);

  return sendEmailViaBroker({
    userId,
    organizationId,
    toEmail: recipientEmail,
    subject,
    body,
    inReplyTo,
    bidId,
    brokerId,
  });
}
