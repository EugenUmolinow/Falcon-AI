import { GoogleGenerativeAI } from '@google/generative-ai';
import type { EmailMessage } from './gmail-service';

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_AI_API_KEY || '');

export interface ParsedOfferData {
  pickUpAt: string;
  pickUpCity: string;
  pickUpState: string;
  pickUpZip?: string;
  pickUpContactName?: string;
  pickUpContactPhone?: string;
  deliverTo: string;
  deliverCity: string;
  deliverState: string;
  deliverZip?: string;
  deliverContactName?: string;
  deliverContactPhone?: string;
  cargoType: string;
  weight?: number;
  dimensions?: string;
  dimensionsLengthIn?: number;
  dimensionsWidthIn?: number;
  dimensionsHeightIn?: number;
  distance?: number; // Distance in miles (extracted from email)
  price?: number;
  pickupDate?: string;
  pickupTime?: string; // Time window like "08:00-12:00" or "14:00"
  deliveryDate?: string;
  deliveryTime?: string; // Time window like "08:00-17:00" or "COB"
  orderNumber?: string; // Broker's order/load number
  postedAt?: string;
  expiresAt?: string;
  specialInstructions?: string;
  palletCount?: number;
  piecesCount?: number;
  loadType?: string;
  vehicleRequired?: string;
  isHazmat?: boolean;
  requiresDockLevel?: boolean;
  isStackable?: boolean;
  isCsaFastLoad?: boolean;
  brokerName?: string;
  brokerEmail?: string;
  brokerReplyToEmail?: string; // Reply-To header for threading
  brokerPhone?: string;
  brokerCompany?: string;
  status: 'pending' | 'accepted' | 'rejected';
}

export async function parseEmailToOffer(email: EmailMessage): Promise<ParsedOfferData | null> {
  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

    const prompt = `You are an AI assistant that extracts structured freight offer data from email messages.

Email Subject: ${email.subject}
Email From: ${email.from}
Email Reply-To: ${email.replyTo || 'N/A'}
Email Body:
${email.body}

Extract the following information and return ONLY a valid JSON object (no markdown, no explanation):

{
  "pickUpAt": "Full pickup address",
  "pickUpCity": "City name",
  "pickUpState": "State (2-letter code like IL, CA, TX)",
  "pickUpZip": "ZIP code (if available)",
  "pickUpContactName": "Contact name (if available)",
  "pickUpContactPhone": "Contact phone (if available)",
  "deliverTo": "Full delivery address",
  "deliverCity": "City name",
  "deliverState": "State (2-letter code)",
  "deliverZip": "ZIP code (if available)",
  "deliverContactName": "Contact name (if available)",
  "deliverContactPhone": "Contact phone (if available)",
  "cargoType": "Type of cargo/freight",
  "weight": number (in lbs, if available),
  "distance": number (distance in miles - look for patterns like "123 miles" in subject or body),
  "dimensions": "Dimensions like 48x40x60 (if available)",
  "price": number (dollar amount, if available),
  "pickupDate": "YYYY-MM-DD format (if available)",
  "deliveryDate": "YYYY-MM-DD format (if available)",
  "specialInstructions": "Any special notes (if available)",
  "palletCount": number (number of pallets, if mentioned like "2 pallets" or "3 PLT"),
  "piecesCount": number (number of pieces/boxes, if available),
  "brokerName": "Broker/company name from 'Posted by' or email signature",
  "brokerEmail": "Broker email address from 'Posted by' or email",
  "brokerReplyToEmail": "Reply-To email address if available (for threading)",
  "brokerPhone": "Broker phone number from email body (look for patterns like 'CALL' or 'TEXT' followed by phone)",
  "brokerCompany": "Full broker company name",
  "status": "pending"
}

Rules:
- If a field is not found in the email, use reasonable defaults or omit optional fields
- Always set status to "pending"
- Extract city and state separately
- Use standard US state abbreviations (IL, CA, TX, etc.)
- For addresses, include street, city, state
- Look for "Posted by COMPANY NAME (email@example.com)" pattern to extract broker info
- Look for phone numbers in text like "CALL 555-1234" or "TEXT 555-1234" or "call/text 555-1234"
- Extract pallet count from phrases like "2 pallets", "3 PLT", "1 pallet @", etc.
- Extract pieces count from phrases like "5 pieces", "10 pcs", etc.
- Extract distance from subject or body - look for patterns like "123 miles" or "456 mi"
- Return ONLY the JSON object, no other text`;

    const result = await model.generateContent(prompt);
    const response = result.response;
    const text = response.text().trim();

    console.log('[Email Parser] Gemini response:', text);

    let jsonText = text;
    if (text.startsWith('```json')) {
      jsonText = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    } else if (text.startsWith('```')) {
      jsonText = text.replace(/```\n?/g, '').trim();
    }

    const parsedData = JSON.parse(jsonText);

    console.log('[Email Parser] Successfully parsed offer data:', parsedData);
    return parsedData;
  } catch (error) {
    console.error('[Email Parser] Error parsing email to offer:', error);
    return null;
  }
}
