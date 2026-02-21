import { getUnreadEmails, getUnreadEmailsFromAllTokens, downloadAttachment, EmailMessageWithSource } from './gmail-service';
import { parseEmailToOffer } from './email-to-offer-parser';
import { parseEmailWithRegex } from './email-regex-parser';
import { geocodeCityState } from './geocoding-service';
import { db } from '../db';
import { offers, brokers, organizations, gmailTokens, brokerMessages, users, bids } from '../../shared/schema';
import { broadcastEvent } from '../websocket-utils';
import { eq, isNull, or, and, gte, sql, desc } from 'drizzle-orm';
import { storage } from '../storage';
import { uploadToObjectStorage, buildOrgPath } from './object-storage-service';
import { nanoid } from 'nanoid';
import { AutoDispatchService } from './auto-dispatch';
import { notifyBrokerMessage, notifyOrganizationDispatchersBrokerMessage } from './notification-service';

let isMonitoring = false;
let monitorInterval: NodeJS.Timeout | null = null;

/**
 * Determine which organization an email belongs to based on recipient email
 * @param toEmail - The To header from email
 * @param tokenOrgId - The organization ID from Gmail token (can be null for shared)
 * @returns The organization ID to use for this email
 */
async function determineEmailOrganization(toEmail: string, tokenOrgId: number | null): Promise<number> {
  // Extract email address from "Name <email@domain.com>" format
  const emailMatch = toEmail.match(/<([^>]+)>/) || toEmail.match(/([^\s]+@[^\s]+)/);
  const cleanEmail = emailMatch ? emailMatch[1] : toEmail;
  
  console.log(`[Email Monitor] Determining organization for recipient: ${cleanEmail}`);
  
  // Find organization by email address
  const allOrgs = await db.select().from(organizations);
  const matchingOrg = allOrgs.find(org => 
    org.emailAddress?.toLowerCase() === cleanEmail.toLowerCase()
  );
  
  if (matchingOrg) {
    console.log(`[Email Monitor] ✓ Matched organization #${matchingOrg.id} (${matchingOrg.name}) by recipient email`);
    return matchingOrg.id;
  }
  
  // If no match and we have a token org, use it
  if (tokenOrgId) {
    console.log(`[Email Monitor] No email match, using token organization #${tokenOrgId}`);
    return tokenOrgId;
  }
  
  // Default to organization 1 for shared tokens
  console.log(`[Email Monitor] No match found, defaulting to organization #1`);
  return 1;
}

// Flag to prevent overlapping email checks
let isCheckingEmails = false;

export async function startEmailMonitoring(intervalMs: number = 60000) {
  if (isMonitoring) {
    console.log('[Email Monitor] Already monitoring');
    return;
  }

  isMonitoring = true;
  console.log(`[Email Monitor] Starting email monitoring (checking every ${intervalMs/1000}s)`);

  const checkEmails = async () => {
    // Prevent overlapping checks
    if (isCheckingEmails) {
      console.log('[Email Monitor] Previous check still running, skipping this cycle');
      return;
    }
    
    isCheckingEmails = true;
    const startTime = Date.now();
    
    try {
      console.log('[Email Monitor] Checking for new emails...');
      
      // Get all unique organization IDs that have Gmail tokens
      const tokens = await db.select({
        organizationId: gmailTokens.organizationId
      }).from(gmailTokens);
      
      // Extract unique organization IDs (including NULL for shared token)
      const uniqueOrgIds = Array.from(new Set(tokens.map(t => t.organizationId)));
      
      console.log(`[Email Monitor] Checking Gmail for ${uniqueOrgIds.length} token(s):`, 
        uniqueOrgIds.map(id => id || 'shared').join(', '));
      
      // Check emails for each organization
      for (const orgId of uniqueOrgIds) {
        await checkEmailsForOrganization(orgId);
      }
      
      const elapsed = Date.now() - startTime;
      console.log(`[Email Monitor] Cycle completed in ${elapsed}ms`);
      
    } catch (error) {
      console.error('[Email Monitor] Error in monitoring cycle:', error);
    } finally {
      isCheckingEmails = false;
    }
  };

  const checkEmailsForOrganization = async (organizationId: number | null) => {
    const orgLabel = organizationId ? `org ${organizationId}` : 'shared';
    
    // Track processed emails in this cycle to prevent duplicates between first and second pass
    const processedInThisCycle = new Set<string>();
    
    // First pass: Check for new offer emails
    try {
      console.log(`[Email Monitor] Checking emails for ${orgLabel}...`);
      
      // For organizations with multiple tokens (rotation pool), check ALL mailboxes
      // For shared/null org, use single token approach
      let emails: Array<{ id: string; threadId: string; messageId?: string; subject: string; from: string; to: string; replyTo?: string; date: Date; body: string; snippet: string; inReplyTo?: string; attachments?: any[]; sourceEmail?: string }>;
      
      if (organizationId !== null) {
        // Check ALL tokens in the pool for this organization
        const allPoolEmails = await getUnreadEmailsFromAllTokens(organizationId, 50);
        emails = allPoolEmails;
      } else {
        // Shared token - use original single-token approach
        const singleEmails = await getUnreadEmails(organizationId, 50);
        emails = singleEmails.map(e => ({ ...e, sourceEmail: undefined }));
      }
      
      if (emails.length === 0) {
        console.log(`[Email Monitor] No new emails for ${orgLabel}`);
      } else {
        console.log(`[Email Monitor] Found ${emails.length} unread emails for ${orgLabel}`);
      }

      for (const email of emails) {
        try {
          console.log(`[Email Monitor] Processing: ${email.subject}`);
          
          // Skip non-offer emails (system notifications, bounces, errors)
          const skipPatterns = [
            /callback automation system error/i,
            /delivery status notification/i,
            /undeliverable/i,
            /mail delivery failed/i,
            /out of office/i,
            /automatic reply/i,
            /auto-reply/i,
            /system error/i,
            /mailer-daemon/i,
            /postmaster/i,
            /no-reply/i,
            /noreply/i,
          ];
          
          const shouldSkip = skipPatterns.some(pattern => 
            pattern.test(email.subject || '') || pattern.test(email.from || '')
          );
          
          if (shouldSkip) {
            console.log(`[Email Monitor] Skipping non-offer email: ${email.subject}`);
            continue;
          }
          
          // Determine actual organization based on recipient email
          const actualOrgId = await determineEmailOrganization(email.to, organizationId);
          
          // Check if this is a reply to our outgoing message (bid/order response)
          if (email.inReplyTo) {
            console.log(`[Email Monitor] Email has inReplyTo: ${email.inReplyTo}, checking if it's a bid/order reply...`);
            
            // Strip all angle brackets from inReplyTo (Gmail sends <messageId>, we store messageId)
            const cleanInReplyTo = email.inReplyTo.replace(/[<>]/g, '');
            console.log(`[Email Monitor] Cleaned inReplyTo: ${cleanInReplyTo}`);
            
            // Find our outgoing message by gmailMessageId AND organizationId (SECURITY: ensure isolation)
            const [parentMessage] = await db.select()
              .from(brokerMessages)
              .where(
                and(
                  eq(brokerMessages.gmailMessageId, cleanInReplyTo),
                  eq(brokerMessages.organizationId, actualOrgId)
                )
              )
              .limit(1);
            
            if (parentMessage && (parentMessage.bidId || parentMessage.orderId)) {
              console.log(`[Email Monitor] ✓ This is a reply to ${parentMessage.bidId ? `bid #${parentMessage.bidId}` : `order #${parentMessage.orderId}`}`);
              
              // Check if this Gmail message was already processed as a broker reply
              // Check by both RFC Message-ID and Gmail internal ID for backwards compatibility
              const messageIdToCheck = email.messageId || email.id;
              const existingReply = await db.select()
                .from(brokerMessages)
                .where(
                  or(
                    eq(brokerMessages.gmailMessageId, messageIdToCheck),
                    eq(brokerMessages.gmailMessageId, email.id)
                  )
                )
                .limit(1);
              
              if (existingReply.length > 0) {
                console.log(`[Email Monitor] Email ${email.id} already processed as broker message #${existingReply[0].id}, skipping`);
                continue;
              }
              
              // Process attachments if any
              const attachments: Array<{
                fileName: string;
                fileUrl: string;
                fileSize: number;
                mimeType: string;
                uploadedAt: string;
              }> = [];

              if (email.attachments && email.attachments.length > 0) {
                console.log(`[Email Monitor] Processing ${email.attachments.length} attachment(s)...`);
                
                for (const emailAttachment of email.attachments) {
                  try {
                    const buffer = await downloadAttachment(email.id, emailAttachment.attachmentId, organizationId);
                    const filename = `${Date.now()}_${nanoid(8)}_${emailAttachment.filename}`;
                    const storageKey = buildOrgPath(actualOrgId, `broker-messages/${email.id}`, filename);
                    await uploadToObjectStorage(storageKey, buffer, emailAttachment.mimeType, actualOrgId, undefined);
                    
                    attachments.push({
                      fileName: emailAttachment.filename,
                      fileUrl: storageKey,
                      fileSize: emailAttachment.size,
                      mimeType: emailAttachment.mimeType,
                      uploadedAt: new Date().toISOString(),
                    });
                    
                    console.log(`[Email Monitor] ✓ Saved attachment: ${emailAttachment.filename}`);
                  } catch (error) {
                    console.error(`[Email Monitor] Error processing attachment:`, error);
                  }
                }
              }
              
              // Save incoming broker reply as broker_message
              const brokerMessage = await storage.createBrokerMessage({
                organizationId: actualOrgId,
                bidId: parentMessage.bidId || null,
                orderId: parentMessage.orderId || null,
                offerId: parentMessage.offerId || null,
                brokerId: parentMessage.brokerId || null,
                direction: 'incoming',
                sentVia: 'gmail',
                fromEmail: email.from,
                toEmail: email.to,
                subject: email.subject,
                body: email.body,
                attachments: attachments.length > 0 ? attachments : null,
                gmailMessageId: email.messageId || email.id, // Prefer RFC Message-ID for threading
                inReplyTo: email.inReplyTo,
                metadata: {
                  threadId: email.threadId,
                  snippet: email.snippet,
                  isReply: true,
                },
              });
              
              console.log(`[Email Monitor] ✓ Saved broker reply for ${parentMessage.bidId ? `bid #${parentMessage.bidId}` : `order #${parentMessage.orderId}`} (${attachments.length} attachment(s))`);
              
              // Mark as processed in this cycle to prevent second pass from processing again
              processedInThisCycle.add(email.id);
              if (email.messageId) {
                processedInThisCycle.add(email.messageId);
              }
              
              // Fetch organizationId from the bid or order entity
              let entityOrganizationId = actualOrgId; // Default to actualOrgId
              if (parentMessage.bidId) {
                const [bid] = await db.select({ organizationId: bids.organizationId })
                  .from(bids)
                  .where(eq(bids.id, parentMessage.bidId))
                  .limit(1);
                entityOrganizationId = bid?.organizationId || actualOrgId;
              } else if (parentMessage.orderId) {
                const [order] = await db.select({ organizationId: offers.organizationId })
                  .from(offers)
                  .where(eq(offers.id, parentMessage.orderId))
                  .limit(1);
                entityOrganizationId = order?.organizationId || actualOrgId;
              }
              
              // Broadcast broker message received event
              broadcastEvent({
                id: 0,
                organizationId: entityOrganizationId,
                userId: null,
                type: 'broker_message_received',
                entityType: parentMessage.bidId ? 'bid' : 'order',
                entityId: parentMessage.bidId || parentMessage.orderId || 0,
                createdAt: new Date(),
                isArchived: false,
                data: {
                  bidId: parentMessage.bidId,
                  orderId: parentMessage.orderId,
                  brokerId: parentMessage.brokerId,
                  message: 'Broker replied to your message',
                },
              });
              
              // Send notification based on bid type (auto vs manual)
              if (parentMessage.bidId && brokerMessage) {
                try {
                  // Get bid details including isAutoBid flag
                  const [bid] = await db.select({ userId: bids.userId, isAutoBid: bids.isAutoBid })
                    .from(bids)
                    .where(eq(bids.id, parentMessage.bidId))
                    .limit(1);
                  
                  if (bid?.isAutoBid) {
                    // Auto-bid: notify ALL dispatchers in organization
                    await notifyOrganizationDispatchersBrokerMessage(brokerMessage, parentMessage.bidId);
                    console.log(`[Email Monitor] ✓ Notification sent to all dispatchers for auto-bid #${parentMessage.bidId}`);
                  } else if (bid?.userId) {
                    // Manual bid: notify only the creator
                    await notifyBrokerMessage(brokerMessage, bid.userId);
                    console.log(`[Email Monitor] ✓ Notification sent to user #${bid.userId}`);
                  }
                } catch (notifyError) {
                  console.error(`[Email Monitor] Failed to send notification:`, notifyError);
                }
              } else if (parentMessage.orderId && brokerMessage) {
                // Order reply: notify order creator
                try {
                  const [order] = await db.select({ userId: offers.userId })
                    .from(offers)
                    .where(eq(offers.id, parentMessage.orderId))
                    .limit(1);
                  
                  if (order?.userId) {
                    await notifyBrokerMessage(brokerMessage, order.userId);
                    console.log(`[Email Monitor] ✓ Notification sent to user #${order.userId}`);
                  }
                } catch (notifyError) {
                  console.error(`[Email Monitor] Failed to send notification:`, notifyError);
                }
              }
              
              // Skip offer parsing - this is a reply, not a new offer
              continue;
            }
          }
          
          // Check if this organization is an offer parser (only org 1 with SelectCSA should parse offers)
          // Other organizations only receive broker replies, they don't parse new offers
          const [parserOrg] = await db.select({ isOfferParser: organizations.isOfferParser })
            .from(organizations)
            .where(eq(organizations.id, actualOrgId))
            .limit(1);
          
          if (!parserOrg?.isOfferParser) {
            console.log(`[Email Monitor] Org ${actualOrgId} is not an offer parser, skipping offer creation for: ${email.subject}`);
            continue;
          }
          
          // Try regex parser first (fast, no API quota)
          let offerData = parseEmailWithRegex(email);
          let parseMethod = 'regex';
          
          // If regex fails, fallback to Gemini AI (TEMPORARILY DISABLED)
          if (!offerData) {
            console.log(`[Email Monitor] Regex parser failed, Gemini fallback DISABLED`);
            // TEMPORARILY DISABLED - uncomment to re-enable Gemini fallback:
            // console.log(`[Email Monitor] Regex parser failed, trying Gemini AI...`);
            // offerData = await parseEmailToOffer(email);
            // parseMethod = 'gemini';
          } else {
            console.log(`[Email Monitor] ✓ Parsed with regex`);
          }
          
          if (!offerData) {
            console.log(`[Email Monitor] Could not parse email with any method, skipping`);
            continue;
          }
          
          console.log(`[Email Monitor] ✓ Successfully parsed with ${parseMethod}`);

          // Check if offer already exists by gmailMessageId (exact email match)
          const existingOfferByMessageId = await db.select()
            .from(offers)
            .where(eq(offers.gmailMessageId, email.id))
            .limit(1);
          
          if (existingOfferByMessageId.length > 0) {
            console.log(`[Email Monitor] Offer already exists by messageId (ID: ${existingOfferByMessageId[0].id}), skipping`);
            continue;
          }

          // Check for duplicate offers by route (same pickup/delivery/broker within 24 hours)
          // This prevents creating multiple offers from repeated/similar emails
          const recentDuplicateOffer = await db.select()
            .from(offers)
            .where(and(
              eq(offers.pickupCity, offerData.pickUpCity || ''),
              eq(offers.pickupState, offerData.pickUpState || ''),
              eq(offers.deliveryCity, offerData.deliverCity || ''),
              eq(offers.deliveryState, offerData.deliverState || ''),
              eq(offers.brokerEmail, offerData.brokerEmail || ''),
              sql`${offers.createdAt} > NOW() - INTERVAL '24 hours'`
            ))
            .limit(1);
          
          if (recentDuplicateOffer.length > 0) {
            console.log(`[Email Monitor] Duplicate offer detected by route (existing ID: ${recentDuplicateOffer[0].id}), skipping`);
            continue;
          }

          // Find or create broker
          let brokerId: number | undefined = undefined;
          if (offerData.brokerEmail) {
            // VALIDATION: Prevent organization's own email from being used as broker email
            const allOrgs = await db.select({ emailAddress: organizations.emailAddress }).from(organizations);
            const orgEmails = allOrgs.map(o => o.emailAddress?.toLowerCase()).filter(Boolean);
            
            if (orgEmails.includes(offerData.brokerEmail.toLowerCase())) {
              console.log(`[Email Monitor] ⚠ Broker email "${offerData.brokerEmail}" matches an organization email, skipping broker creation`);
              offerData.brokerEmail = undefined;
            }
          }
          
          if (offerData.brokerEmail) {
            let broker = await storage.getBrokerByEmail(offerData.brokerEmail);
            
            if (!broker) {
              // Truncate long values to fit database constraints
              const brokerData = {
                email: offerData.brokerEmail?.substring(0, 150) || null,
                replyToEmail: offerData.brokerReplyToEmail?.substring(0, 150) || null,
                name: offerData.brokerName?.substring(0, 300) || null,
                phone: offerData.brokerPhone?.substring(0, 30) || null,
                company: offerData.brokerCompany?.substring(0, 300) || null,
              };
              
              // Create new broker
              broker = await storage.createBroker(brokerData);
              console.log(`[Email Monitor] Created new broker #${broker.id}: ${broker.email}`);
            } else {
              // Update broker info if we have new data
              const updates: any = {};
              if (offerData.brokerName && !broker.name) updates.name = offerData.brokerName;
              if (offerData.brokerPhone && !broker.phone) updates.phone = offerData.brokerPhone;
              if (offerData.brokerCompany && !broker.company) updates.company = offerData.brokerCompany;
              if (offerData.brokerReplyToEmail && !broker.replyToEmail) updates.replyToEmail = offerData.brokerReplyToEmail;
              
              if (Object.keys(updates).length > 0) {
                const updated = await storage.updateBroker(broker.id, updates);
                if (updated) {
                  broker = updated;
                  console.log(`[Email Monitor] Updated broker #${broker.id} with new info`);
                }
              }
            }
            
            brokerId = broker.id;
          }

          // Save real email price (no automatic calculation)
          // Use ?? instead of || to preserve explicit $0 prices
          const realPrice = offerData.price ?? null;

          // Geocode pickup and delivery locations
          const pickupGeocode = await geocodeCityState(offerData.pickUpCity, offerData.pickUpState);
          const deliveryGeocode = await geocodeCityState(offerData.deliverCity, offerData.deliverState);

          // Create ONE shared offer (organizationId = null, visible to all organizations)
          const [newOffer] = await db.insert(offers).values({
            userId: 1,
            organizationId: null, // Shared offer - no specific organization
            gmailMessageId: email.messageId || email.id, // Prefer RFC Message-ID for threading
            originalSubject: email.subject, // Save original subject for Gmail threading (Re: prefix)
            brokerId: brokerId,
            brokerEmail: offerData.brokerEmail || null,
            brokerReplyToEmail: offerData.brokerReplyToEmail || null,
            orderNumber: offerData.orderNumber || null,
            pickupAddress: offerData.pickUpAt,
            pickupCity: offerData.pickUpCity,
            pickupState: offerData.pickUpState,
            pickupLat: pickupGeocode?.lat || null,
            pickupLng: pickupGeocode?.lng || null,
            pickupContactName: offerData.pickUpContactName,
            pickupContactPhone: offerData.pickUpContactPhone,
            pickupZipCode: offerData.pickUpZip,
            pickupDate: offerData.pickupDate ? new Date(offerData.pickupDate) : null,
            deliveryAddress: offerData.deliverTo,
            deliveryCity: offerData.deliverCity,
            deliveryState: offerData.deliverState,
            deliveryLat: deliveryGeocode?.lat || null,
            deliveryLng: deliveryGeocode?.lng || null,
            deliveryContactName: offerData.deliverContactName,
            deliveryContactPhone: offerData.deliverContactPhone,
            deliveryZipCode: offerData.deliverZip,
            deliveryDate: offerData.deliveryDate ? new Date(offerData.deliveryDate) : null,
            cargoDescription: offerData.cargoType,
            cargoWeight: offerData.weight,
            cargoDimensions: offerData.dimensions,
            dimensionsLengthIn: offerData.dimensionsLengthIn,
            dimensionsWidthIn: offerData.dimensionsWidthIn,
            dimensionsHeightIn: offerData.dimensionsHeightIn,
            palletCount: offerData.palletCount,
            piecesCount: offerData.piecesCount,
            distanceMiles: offerData.distance || null,
            loadType: offerData.loadType?.substring(0, 100) || null,
            vehicleRequired: offerData.vehicleRequired?.substring(0, 100) || null,
            isHazmat: offerData.isHazmat || false,
            requiresDockLevel: offerData.requiresDockLevel || false,
            isStackable: offerData.isStackable || false,
            isCsaFastLoad: offerData.isCsaFastLoad || false,
            postedAt: offerData.postedAt ? new Date(offerData.postedAt) : null,
            expiresAt: offerData.expiresAt ? new Date(offerData.expiresAt) : null,
            price: realPrice,
            specialInstructions: offerData.specialInstructions,
            status: 'pending',
          }).returning();
          
          console.log(`[Email Monitor] ✓ Created shared offer #${newOffer.id}`);

          // Get all active organizations for notifications and auto-dispatch
          const activeOrgs = await db.select()
            .from(organizations)
            .where(eq(organizations.isActive, true));
          
          console.log(`[Email Monitor] Broadcasting to ${activeOrgs.length} active organization(s)`);

          // Process attachments once (shared across all organization copies)
          const attachments: Array<{
            fileName: string;
            fileUrl: string;
            fileSize: number;
            mimeType: string;
            uploadedAt: string;
          }> = [];

          if (email.attachments && email.attachments.length > 0) {
            console.log(`[Email Monitor] Processing ${email.attachments.length} attachment(s)...`);
            
            for (const emailAttachment of email.attachments) {
              try {
                const buffer = await downloadAttachment(email.id, emailAttachment.attachmentId, organizationId);
                const filename = `${Date.now()}_${nanoid(8)}_${emailAttachment.filename}`;
                const storageKey = buildOrgPath(null, `broker-messages/${email.id}`, filename);
                await uploadToObjectStorage(storageKey, buffer, emailAttachment.mimeType, null, undefined);

                attachments.push({
                  fileName: emailAttachment.filename,
                  fileUrl: storageKey,
                  fileSize: emailAttachment.size,
                  mimeType: emailAttachment.mimeType,
                  uploadedAt: new Date().toISOString(),
                });

                console.log(`[Email Monitor] ✓ Saved attachment: ${emailAttachment.filename}`);
              } catch (error) {
                console.error(`[Email Monitor] Error processing attachment:`, error);
              }
            }
          }

          // Broadcast to all active organizations
          for (const org of activeOrgs) {
            // Save broker message for each organization
            await storage.createBrokerMessage({
              organizationId: org.id,
              offerId: newOffer.id,
              brokerId: brokerId || null,
              direction: 'incoming',
              sentVia: 'gmail',
              fromEmail: email.from,
              toEmail: email.to,
              subject: email.subject,
              body: email.body,
              attachments: attachments.length > 0 ? attachments : null,
              gmailMessageId: email.messageId || email.id, // Prefer RFC Message-ID for threading
              inReplyTo: email.inReplyTo || null,
              metadata: {
                threadId: email.threadId,
                snippet: email.snippet,
                parseMethod,
              },
            });

            // Broadcast new offer event for this organization
            broadcastEvent({
              id: 0,
              organizationId: org.id,
              userId: null,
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
                price: realPrice,
                source: 'email',
                message: `New freight offer from ${offerData.pickUpCity}, ${offerData.pickUpState} to ${offerData.deliverCity}, ${offerData.deliverState}`
              }
            });

            // Broadcast broker message event for this organization
            broadcastEvent({
              id: 0,
              organizationId: org.id,
              userId: null,
              type: 'broker_message_received',
              entityType: 'offer',
              entityId: newOffer.id,
              createdAt: new Date(),
              isArchived: false,
              data: {
                offerId: newOffer.id,
                brokerId: brokerId,
                message: 'New freight offer email received from broker',
              }
            });
          }
          
          // Trigger auto-dispatch for ALL active organizations with full auto-mode
          // (shared offers can be bid on by any organization)
          await handleAutoDispatchForNewOffer(newOffer.id);
          
          console.log(`[Email Monitor] ✓ Completed processing for ${activeOrgs.length} organization(s)`);

          // Note: gmail.readonly scope doesn't allow modifying messages
          // Emails will remain unread, but system can handle duplicate processing
        } catch (error) {
          console.error(`[Email Monitor] Error processing email:`, error);
        }
      }
    } catch (error) {
      console.error(`[Email Monitor] Error in first pass for ${orgLabel}:`, error);
    }

    // Note: Second pass (broker reply search by email address) was removed to eliminate offer delays
    // First pass handles 99%+ of broker replies via inReplyTo header matching
    // The rare edge case where broker sends a NEW email (not reply) will not be auto-matched
  };

  await checkEmails();
  
  monitorInterval = setInterval(checkEmails, intervalMs);
}

export function stopEmailMonitoring() {
  if (monitorInterval) {
    clearInterval(monitorInterval);
    monitorInterval = null;
  }
  isMonitoring = false;
  console.log('[Email Monitor] Stopped');
}

export function isEmailMonitoringActive(): boolean {
  return isMonitoring;
}

/**
 * Handle auto-dispatch for newly created offers based on dispatcher settings
 * Checks ALL active organizations and triggers auto-dispatch for those with full mode
 * @param offerId - The offer ID to potentially auto-dispatch
 */
async function handleAutoDispatchForNewOffer(offerId: number) {
  try {
    console.log(`[Auto-Dispatch] Checking all active organizations for offer #${offerId}`);
    
    // Get all active organizations
    const activeOrgs = await db.select()
      .from(organizations)
      .where(eq(organizations.isActive, true));
    
    if (activeOrgs.length === 0) {
      console.log(`[Auto-Dispatch] No active organizations found`);
      return;
    }
    
    console.log(`[Auto-Dispatch] Found ${activeOrgs.length} active organization(s) to check`);
    
    // Process each organization
    for (const org of activeOrgs) {
      try {
        console.log(`[Auto-Dispatch] Checking organization #${org.id} (${org.name})`);
        
        // Check if organization already has bid(s) for this offer (prevent duplicates)
        const existingBids = await db.select()
          .from(bids)
          .where(and(
            eq(bids.offerId, offerId),
            eq(bids.organizationId, org.id)
          ))
          .limit(1);
        
        if (existingBids.length > 0) {
          console.log(`[Auto-Dispatch] Organization #${org.id} already has bid(s) for offer #${offerId}, skipping`);
          continue;
        }
        
        // Get organization-level dispatch settings
        const settings = await storage.getDispatchSettings(org.id);
        
        if (!settings) {
          console.log(`[Auto-Dispatch] Organization #${org.id} has no dispatch settings, skipping`);
          continue;
        }
        
        console.log(`[Auto-Dispatch] Organization #${org.id} has mode: ${settings.autoMode}`);
        
        if (settings.autoMode === 'full') {
          // Full auto mode - execute auto-dispatch immediately
          console.log(`[Auto-Dispatch] Organization #${org.id} has FULL auto mode - executing auto-dispatch for offer #${offerId}`);
          
          // Use autoDispatchUserId if configured, otherwise fall back to role-based selection
          let dispatchUserId: number;
          
          if (settings.autoDispatchUserId) {
            dispatchUserId = settings.autoDispatchUserId;
            console.log(`[Auto-Dispatch] Using configured autoDispatchUserId: ${dispatchUserId} for org #${org.id}`);
          } else {
            // Fallback: Get a user from organization (prioritize admin/full roles)
            const orgUsers = await db.select()
              .from(users)
              .where(eq(users.organizationId, org.id));
            
            if (orgUsers.length === 0) {
              console.log(`[Auto-Dispatch] No users found for organization #${org.id}, skipping`);
              continue;
            }
            
            const sortedUsers = orgUsers.sort((a, b) => {
              const roleOrder: Record<string, number> = { admin: 0, full: 1, dispatcher: 2, tracker_full: 3, accountant: 4, tracker: 5 };
              return (roleOrder[a.role] || 99) - (roleOrder[b.role] || 99);
            });
            
            dispatchUserId = sortedUsers[0].id;
            console.log(`[Auto-Dispatch] No autoDispatchUserId configured, using user #${dispatchUserId} (role-based) for org #${org.id}`);
          }
          
          const autoDispatchService = new AutoDispatchService(storage);
          const result = await autoDispatchService.dispatchOffer(offerId, dispatchUserId, undefined, org.id);
          
          if (result.success) {
            console.log(`[Auto-Dispatch] ✓ Organization #${org.id} successfully auto-dispatched offer #${offerId}: ${result.bidsCreated} bid(s) created, email sent: ${result.emailSent}`);
            
            // Broadcast auto-dispatch success event
            broadcastEvent({
              id: 0,
              organizationId: org.id,
              userId: dispatchUserId,
              type: 'auto_dispatch_success',
              entityType: 'offer',
              entityId: offerId,
              createdAt: new Date(),
              isArchived: false,
              data: {
                offerId,
                bidsCreated: result.bidsCreated,
                matchedVehicles: result.matchedVehicles,
                emailSent: result.emailSent,
                message: `Auto-dispatched offer #${offerId}: ${result.bidsCreated} bid(s) created`,
              }
            });
          } else {
            console.log(`[Auto-Dispatch] ✗ Organization #${org.id} auto-dispatch failed for offer #${offerId}: ${result.errors?.join(', ')}`);
          }
        } else if (settings.autoMode === 'semi') {
          // Semi-auto mode - create bids with pending_approval status, no email sent
          console.log(`[Auto-Dispatch] Organization #${org.id} has SEMI mode - creating bids pending approval for offer #${offerId}`);
          
          // Use autoDispatchUserId if configured, otherwise fall back to role-based selection
          let dispatchUserId: number;
          
          if (settings.autoDispatchUserId) {
            dispatchUserId = settings.autoDispatchUserId;
            console.log(`[Auto-Dispatch] Using configured autoDispatchUserId: ${dispatchUserId} for org #${org.id} (semi mode)`);
          } else {
            // Fallback: Get a user from organization (prioritize admin/full roles)
            const orgUsers = await db.select()
              .from(users)
              .where(eq(users.organizationId, org.id));
            
            if (orgUsers.length === 0) {
              console.log(`[Auto-Dispatch] No users found for organization #${org.id}, skipping`);
              continue;
            }
            
            const sortedUsers = orgUsers.sort((a, b) => {
              const roleOrder: Record<string, number> = { admin: 0, full: 1, dispatcher: 2, tracker_full: 3, accountant: 4, tracker: 5 };
              return (roleOrder[a.role] || 99) - (roleOrder[b.role] || 99);
            });
            
            dispatchUserId = sortedUsers[0].id;
            console.log(`[Auto-Dispatch] No autoDispatchUserId configured, using user #${dispatchUserId} (role-based) for org #${org.id} (semi mode)`);
          }
          
          const autoDispatchService = new AutoDispatchService(storage);
          const result = await autoDispatchService.dispatchOffer(offerId, dispatchUserId, undefined, org.id);
          
          if (result.success) {
            console.log(`[Auto-Dispatch] ✓ Organization #${org.id} SEMI mode: ${result.bidsCreated} bid(s) created PENDING APPROVAL for offer #${offerId}`);
            
            // Broadcast notification for dispatcher to review and approve
            broadcastEvent({
              id: 0,
              organizationId: org.id,
              userId: dispatchUserId,
              type: 'bids_pending_approval',
              entityType: 'offer',
              entityId: offerId,
              createdAt: new Date(),
              isArchived: false,
              data: {
                offerId,
                bidsCreated: result.bidsCreated,
                matchedVehicles: result.matchedVehicles,
                message: `${result.bidsCreated} bid(s) awaiting approval for offer #${offerId}`,
                requiresApproval: true,
              }
            });
          } else {
            console.log(`[Auto-Dispatch] ✗ Organization #${org.id} semi-auto dispatch failed for offer #${offerId}: ${result.errors?.join(', ')}`);
          }
        } else {
          // Manual mode - do nothing
          console.log(`[Auto-Dispatch] Organization #${org.id} has MANUAL mode - no auto-dispatch for offer #${offerId}`);
        }
      } catch (orgError) {
        console.error(`[Auto-Dispatch] Error processing organization #${org.id} for offer #${offerId}:`, orgError);
        // Continue with next organization
      }
    }
    
    console.log(`[Auto-Dispatch] Completed checking all organizations for offer #${offerId}`);
    
  } catch (error) {
    console.error(`[Auto-Dispatch] Error handling auto-dispatch for offer #${offerId}:`, error);
  }
}
