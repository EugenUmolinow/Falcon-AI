import { getGmailClient, getAllOrgTokensWithClients } from './gmail-client';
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
  messageId?: string; // RFC Message-ID header (for threading) - format: xxx@mail.gmail.com (without angle brackets)
  subject: string;
  from: string;
  to: string;
  replyTo?: string;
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

// Extended email message with source mailbox info
export interface EmailMessageWithSource extends EmailMessage {
  sourceEmail: string; // Which mailbox this email came from
}

// Get unread emails from ALL tokens in the organization pool
// This ensures broker replies are captured regardless of which pool email received them
export async function getUnreadEmailsFromAllTokens(organizationId: number, maxResultsPerToken: number = 50): Promise<EmailMessageWithSource[]> {
  const clients = await getAllOrgTokensWithClients(organizationId);
  
  if (clients.length === 0) {
    console.log(`[Gmail] No valid tokens for org ${organizationId}`);
    return [];
  }
  
  console.log(`[Gmail] Checking ${clients.length} mailboxes for org ${organizationId}`);
  
  const allEmails: EmailMessageWithSource[] = [];
  const seenMessageIds = new Set<string>();
  
  for (const { email, client } of clients) {
    try {
      const response = await client.users.messages.list({
        userId: 'me',
        q: 'is:unread',
        maxResults: maxResultsPerToken,
      });
      
      const messages = response.data.messages || [];
      
      if (messages.length === 0) {
        console.log(`[Gmail] No unread in ${email}`);
        continue;
      }
      
      console.log(`[Gmail] Found ${messages.length} unread in ${email}`);
      
      for (const message of messages) {
        // Skip if already seen (dedup across mailboxes)
        if (seenMessageIds.has(message.id!)) continue;
        seenMessageIds.add(message.id!);
        
        try {
          const msg = await client.users.messages.get({
            userId: 'me',
            id: message.id!,
            format: 'full',
          });
          
          const parsed = parseEmailMessage(msg.data);
          allEmails.push({
            ...parsed,
            sourceEmail: email
          });
        } catch (msgError) {
          console.error(`[Gmail] Error fetching message ${message.id} from ${email}:`, msgError);
        }
      }
    } catch (error) {
      console.error(`[Gmail] Error checking mailbox ${email}:`, error);
    }
  }
  
  console.log(`[Gmail] Total: ${allEmails.length} unique emails from ${clients.length} mailboxes (org ${organizationId})`);
  return allEmails;
}

function parseEmailMessage(message: gmail_v1.Schema$Message): EmailMessage {
  const headers = message.payload?.headers || [];
  
  const getHeader = (name: string): string => {
    const header = headers.find(h => h.name?.toLowerCase() === name.toLowerCase());
    return header?.value || '';
  };

  const subject = getHeader('Subject');
  const from = getHeader('From');
  const to = getHeader('To');
  const replyTo = getHeader('Reply-To');
  const dateStr = getHeader('Date');
  const inReplyTo = getHeader('In-Reply-To');
  const rawMessageId = getHeader('Message-ID') || getHeader('Message-Id');
  // Strip angle brackets from Message-ID: <xxx@mail.gmail.com> -> xxx@mail.gmail.com
  const messageId = rawMessageId ? rawMessageId.replace(/^<|>$/g, '') : undefined;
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
    messageId, // RFC Message-ID for threading
    subject,
    from,
    to,
    replyTo: replyTo || undefined,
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

// Search emails from broker in a specific dispatcher mailbox
// Used for multi-user Gmail when we need to check the mailbox that sent the bid
export async function searchEmailsByBrokerInMailbox(
  brokerEmail: string,
  dispatcherEmail: string,
  hoursBack: number = 48,
  maxResults: number = 20
): Promise<EmailMessage[]> {
  try {
    const { getGmailClientByEmail } = await import('./gmail-client');
    const { client: gmail, error } = await getGmailClientByEmail(dispatcherEmail);
    
    if (!gmail) {
      console.log(`[Gmail] Cannot check mailbox ${dispatcherEmail}: ${error}`);
      return [];
    }
    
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
    console.log(`[Gmail] Found ${emails.length} unread messages from ${brokerEmail} in ${dispatcherEmail} mailbox`);
    
    return emails;
  } catch (error) {
    console.error(`[Gmail] Error searching emails from ${brokerEmail} in ${dispatcherEmail}:`, error);
    return [];
  }
}
