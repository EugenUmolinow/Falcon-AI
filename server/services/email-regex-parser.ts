import type { EmailMessage } from './gmail-service';
import type { ParsedOfferData } from './email-to-offer-parser';

/**
 * Attempts to parse freight offer email using regex patterns
 * This is faster and doesn't use API quota
 * Returns null if email doesn't match standard format
 */
export function parseEmailWithRegex(email: EmailMessage): ParsedOfferData | null {
  try {
    const { subject, body, from, replyTo } = email;
    
    // Standard freight email format from Alliance Posted Load:
    // [TRUCK_TYPE] from [PICKUP_CITY, PICKUP_STATE] to [DELIVERY_CITY, DELIVERY_STATE] - [DESCRIPTION] : [MILES] miles, [WEIGHT] lbs. - Posted by [BROKER_COMPANY] ([BROKER_EMAIL])
    
    const subjectPattern = /^(.+?)\s+from\s+([^,]+),\s*([A-Z]{2})\s+to\s+([^,]+),\s*([A-Z]{2})\s*-\s*(.+?)\s*:\s*(\d+)\s*miles,\s*(\d+)\s*lbs\.\s*-\s*Posted by\s+(.+?)\s*\(([^\)]+)\)/i;
    
    const match = subject.match(subjectPattern);
    
    if (!match) {
      return null; // Email doesn't match standard format
    }
    
    const [
      ,
      truckType,
      pickupCity,
      pickupState,
      deliveryCity,
      deliveryState,
      description,
      miles,
      weight,
      brokerCompany,
      brokerEmail
    ] = match;
    
    console.log(`[Regex Parser] Extracted from subject:`);
    console.log(`  - Broker Company: "${brokerCompany}"`);
    console.log(`  - Broker Email: "${brokerEmail}"`);
    
    // Extract broker name from body
    let brokerName: string | undefined;
    const brokerNamePattern = /(?:Broker\s+Name|Contact\s+Name)[\s:]+(.+?)(?=Broker\s+(?:Company|Phone)|Email:|Posted:|Load\s+Type:|$)/i;
    const brokerNameMatch = body.match(brokerNamePattern);
    if (brokerNameMatch) {
      brokerName = brokerNameMatch[1].trim();
    }
    
    // Extract phone from body
    let brokerPhone: string | undefined;
    const phonePattern = /(?:Broker\s+Phone|Phone|CALL|TEXT|TEL)[\s:]*(\d{3}[-.\s]?\d{3}[-.\s]?\d{4})/i;
    const phoneMatch = body.match(phonePattern);
    if (phoneMatch) {
      const cleanPhone = phoneMatch[1].replace(/[^\d]/g, '');
      if (cleanPhone.length === 10) {
        brokerPhone = `${cleanPhone.slice(0, 3)}.${cleanPhone.slice(3, 6)}.${cleanPhone.slice(6)}`;
      }
    }
    
    // Extract price (Posted Amount)
    let price: number | undefined;
    const pricePattern = /(?:Posted\s+Amount|Price)[\s:]*\$\s*(\d+(?:,\d{3})*(?:\.\d{2})?)/i;
    const priceMatch = body.match(pricePattern);
    if (priceMatch) {
      price = parseFloat(priceMatch[1].replace(/,/g, ''));
    }
    
    // Extract dimensions (format: 30L x 30W x 30H or 30 x 30 x 30)
    let dimensions: string | undefined;
    let dimensionsLengthIn: number | undefined;
    let dimensionsWidthIn: number | undefined;
    let dimensionsHeightIn: number | undefined;
    const dimensionsPattern = /Dimensions[\s:]*(\d+)[LlxX\s]+(\d+)[WwxX\s]+(\d+)[Hh]?/i;
    const dimensionsMatch = body.match(dimensionsPattern);
    if (dimensionsMatch) {
      dimensionsLengthIn = parseInt(dimensionsMatch[1], 10);
      dimensionsWidthIn = parseInt(dimensionsMatch[2], 10);
      dimensionsHeightIn = parseInt(dimensionsMatch[3], 10);
      dimensions = `${dimensionsLengthIn}L x ${dimensionsWidthIn}W x ${dimensionsHeightIn}H`;
    }
    
    // Extract pallet count
    let palletCount: number | undefined;
    const palletPattern = /(\d+)\s*(?:pallet|plt|skid)s?/i;
    const palletMatch = body.match(palletPattern);
    if (palletMatch) {
      palletCount = parseInt(palletMatch[1], 10);
    }
    
    // Extract pieces count
    let piecesCount: number | undefined;
    const piecesPattern = /Pieces[\s:]*(\d+)/i;
    const piecesMatch = body.match(piecesPattern);
    if (piecesMatch) {
      piecesCount = parseInt(piecesMatch[1], 10);
    }
    
    // Extract Load Type
    let loadType: string | undefined;
    const loadTypePattern = /Load\s+Type[\s:]*(.+?)(?=Vehicle\s+required|Pieces:|Weight:|Dimensions:|Stackable:|Hazmat:|Dock\s+Level:|Posted:|Expires:|$)/i;
    const loadTypeMatch = body.match(loadTypePattern);
    if (loadTypeMatch) {
      loadType = loadTypeMatch[1].trim();
    }
    
    // Extract Vehicle Required
    let vehicleRequired: string | undefined;
    const vehiclePattern = /Vehicle\s+required[\s:]*(.+?)(?=Pieces:|Weight:|Dimensions:|Stackable:|Hazmat:|Dock\s+Level:|Posted:|Expires:|Load\s+Type:|$)/i;
    const vehicleMatch = body.match(vehiclePattern);
    if (vehicleMatch) {
      vehicleRequired = vehicleMatch[1].trim();
    }
    
    // Extract boolean flags
    let isHazmat = false;
    const hazmatPattern = /Hazmat[\s:]*(.+?)(?=Dock\s+Level:|Stackable:|CSA|Pieces:|Weight:|Posted:|Expires:|$)/i;
    const hazmatMatch = body.match(hazmatPattern);
    if (hazmatMatch) {
      isHazmat = hazmatMatch[1].trim().toLowerCase() === 'yes';
    }
    
    let requiresDockLevel = false;
    const dockPattern = /Dock\s+Level[\s:]*(.+?)(?=Hazmat:|Stackable:|CSA|Pieces:|Weight:|Posted:|Expires:|$)/i;
    const dockMatch = body.match(dockPattern);
    if (dockMatch) {
      requiresDockLevel = dockMatch[1].trim().toLowerCase() === 'yes';
    }
    
    let isStackable = false;
    const stackablePattern = /Stackable[\s:]*(.+?)(?=Hazmat:|Dock\s+Level:|CSA|Pieces:|Weight:|Posted:|Expires:|$)/i;
    const stackableMatch = body.match(stackablePattern);
    if (stackableMatch) {
      isStackable = stackableMatch[1].trim().toLowerCase() === 'yes';
    }
    
    let isCsaFastLoad = false;
    const csaPattern = /CSA\/Fast\s+Load[\s:]*(.+?)(?=Hazmat:|Dock\s+Level:|Stackable:|Pieces:|Weight:|Posted:|Expires:|$)/i;
    const csaMatch = body.match(csaPattern);
    if (csaMatch) {
      isCsaFastLoad = csaMatch[1].trim().toLowerCase() === 'yes';
    }
    
    // Extract special instructions / notes
    // Multiple patterns to handle different email formats
    let specialInstructions: string | undefined;
    
    // Pattern 1: "Notes:" at start of line (plain text)
    // Pattern 2: "Notes:" anywhere (for HTML emails where line breaks may be different)
    // Pattern 3: After HTML tags like <td>Notes:</td>
    const notesPatterns = [
      /^Notes:\s*(.+?)(?:\n|$)/im,                         // Standard: Notes: at start of line
      /Notes:\s*([A-Z0-9][^<\n]{2,}?)(?:\s*<|$|\n)/i,     // HTML: Notes: followed by text until < or newline
      /Notes:\s*<[^>]*>([^<]+)</i,                         // HTML: Notes: <tag>text</tag>
      />\s*Notes:\s*<\/[^>]+>\s*<[^>]*>([^<]+)</i,        // HTML table: >Notes:</td><td>text</td>
    ];
    
    for (const pattern of notesPatterns) {
      const notesMatch = body.match(pattern);
      if (notesMatch && notesMatch[1]) {
        const extracted = notesMatch[1].trim();
        // Skip if looks like CSS, empty, or just N/A
        if (extracted.length > 0 && 
            !extracted.startsWith('{') && 
            !/^\s*\{/.test(extracted) &&
            extracted.toUpperCase() !== 'N/A' &&
            extracted !== '-' &&
            extracted.length >= 2) {
          specialInstructions = extracted;
          console.log(`[Regex Parser] Extracted notes: "${specialInstructions}"`);
          break;
        }
      }
    }
    
    // Debug: Log if Notes: was found in body but not extracted
    if (!specialInstructions && body.includes('Notes:')) {
      const notesIndex = body.indexOf('Notes:');
      const snippet = body.substring(notesIndex, Math.min(notesIndex + 100, body.length));
      console.log(`[Regex Parser] Notes: found but not extracted. Snippet: "${snippet.replace(/\n/g, '\\n')}"`);
    }
    
    // Extract posted and expires dates with timezone support
    let postedAt: string | undefined;
    let expiresAt: string | undefined;
    
    // US timezone offsets (hours from UTC)
    const timezoneOffsets: Record<string, number> = {
      'EST': -5, 'EDT': -4,  // Eastern
      'CST': -6, 'CDT': -5,  // Central
      'MST': -7, 'MDT': -6,  // Mountain
      'PST': -8, 'PDT': -7,  // Pacific
      'ET': -5, 'CT': -6, 'MT': -7, 'PT': -8  // Generic (assume standard)
    };
    
    // Helper to convert local time to UTC
    const convertToUTC = (year: string, month: string, day: string, hour: string, minute: string, tz?: string): string => {
      const fullYear = year.length === 2 ? `20${year}` : year;
      let hourNum = parseInt(hour, 10);
      const offset = tz ? (timezoneOffsets[tz.toUpperCase()] || -5) : -5; // Default to EST
      
      // Convert to UTC by subtracting the offset (offset is negative, so we add its absolute value)
      const date = new Date(Date.UTC(
        parseInt(fullYear, 10),
        parseInt(month, 10) - 1,
        parseInt(day, 10),
        hourNum - offset, // Subtract negative offset = add hours
        parseInt(minute, 10)
      ));
      
      return date.toISOString().replace('T', ' ').replace('Z', '').slice(0, 19);
    };
    
    // Pattern includes optional timezone (EST, CST, PST, EDT, etc.)
    const postedPattern = /Posted[\s:]*(\d{1,2})\/(\d{1,2})\/(\d{2,4})\s+(\d{1,2}):(\d{2})(?:\s*([A-Z]{2,3}))?/i;
    const postedMatch = body.match(postedPattern);
    if (postedMatch) {
      const [, month, day, year, hour, minute, tz] = postedMatch;
      postedAt = convertToUTC(year, month, day, hour, minute, tz);
      if (tz) console.log(`[Regex Parser] Posted timezone detected: ${tz}`);
    }
    
    const expiresPattern = /Expires[\s:]*(\d{1,2})\/(\d{1,2})\/(\d{2,4})\s+(\d{1,2}):(\d{2})(?:\s*([A-Z]{2,3}))?/i;
    const expiresMatch = body.match(expiresPattern);
    if (expiresMatch) {
      const [, month, day, year, hour, minute, tz] = expiresMatch;
      expiresAt = convertToUTC(year, month, day, hour, minute, tz);
      if (tz) console.log(`[Regex Parser] Expires timezone detected: ${tz}`);
    }
    
    // Extract order number from subject or body (patterns: "Order# 12345", "Load# ABC-123", "Ref: 12345", "Bid on Order #221545")
    let orderNumber: string | undefined;
    const orderNumberPatterns = [
      /Bid\s+on\s+Order\s*#\s*(\d+)/i,         // "Bid on Order #221545" - Alliance load board format
      /Order\s*#\s*:?\s*([A-Z0-9\-]+)/i,       // "Order# 12345-ABC" or "Order #: ABC123"
      /Load\s*#\s*:?\s*([A-Z0-9\-]+)/i,        // "Load# FF-2024-8765"
      /Ref\s*:?\s*([A-Z]{2,4}-\d{4,})/i,       // "Ref: TXL-99887"
      /Reference\s*#?\s*:?\s*([A-Z0-9\-]+)/i,  // "Reference: ABC123"
      /PO\s*#\s*:?\s*([A-Z0-9\-]+)/i,          // "PO# 12345"
    ];
    for (const pattern of orderNumberPatterns) {
      const match = subject.match(pattern) || body.match(pattern);
      if (match && match[1].length >= 4) { // Minimum 4 characters to avoid false positives
        orderNumber = match[1].trim();
        console.log(`[Regex Parser] Extracted order/load ID: "${orderNumber}"`);
        break;
      }
    }
    
    // Extract pickup and delivery times (patterns: "Pickup Time: 08:00-12:00", "PU: 9am-1pm")
    let pickupTime: string | undefined;
    let deliveryTime: string | undefined;
    
    // Pickup time patterns - look for time ranges with : or am/pm
    const pickupTimePatterns = [
      /Pickup\s+Time[\s:]+(\d{1,2}:\d{2}\s*[-–]\s*\d{1,2}:\d{2})/i,              // "Pickup Time: 08:00-12:00"
      /PU[\s:]+\d{1,2}\/\d{1,2}\/\d{2,4}[\s\-]+(\d{1,2}(?::\d{2})?\s*(?:am|pm)\s*[-–]\s*\d{1,2}(?::\d{2})?\s*(?:am|pm))/i, // "PU: 12/21/2024 - 9am-1pm"
      /Pick\s*up[\s:]+(?:\d{1,2}\/\d{1,2}\/\d{2,4}\s+)?(?:at\s+)?(\d{1,2}:\d{2})/i, // "Pick up: 12/22/2024 at 10:00"
      /Pickup[\s:]+(\d{1,2}(?::\d{2})?\s*(?:am|pm)\s*[-–]\s*\d{1,2}(?::\d{2})?\s*(?:am|pm))/i, // "Pickup: 9am-1pm"
    ];
    for (const pattern of pickupTimePatterns) {
      const match = body.match(pattern);
      if (match) {
        pickupTime = match[1].trim();
        break;
      }
    }
    
    // Delivery time patterns
    const deliveryTimePatterns = [
      /Delivery\s+Time[\s:]+(\d{1,2}:\d{2}\s*[-–]\s*\d{1,2}:\d{2})/i,            // "Delivery Time: 14:00-17:00"
      /DEL[\s:]+\d{1,2}\/\d{1,2}\/\d{2,4}[\s\-]+Deliver\s+by\s+(\d{1,2}(?::\d{2})?\s*(?:am|pm)?)/i, // "DEL: 12/22/2024 - Deliver by 5pm"
      /Deliver(?:y)?[\s:]+(?:\d{1,2}\/\d{1,2}\/\d{2,4}\s+)?(?:at\s+)?(\d{1,2}:\d{2})/i, // "Delivery: 12/22/2024 at 18:00"
      /Deliver\s+by[\s:]+(\d{1,2}(?::\d{2})?\s*(?:am|pm)?)/i,                    // "Deliver by 5pm"
    ];
    for (const pattern of deliveryTimePatterns) {
      const match = body.match(pattern);
      if (match) {
        deliveryTime = match[1].trim();
        break;
      }
    }
    
    // Extract ZIP codes from email body
    let pickUpZip: string | undefined;
    let deliverZip: string | undefined;
    
    // Debug: Log a snippet of the body to see PU/DEL format
    const puSection = body.match(/PU[\s:][^\n]*(?:\n[^\n]*){0,2}/im);
    const delSection = body.match(/DEL[\s:][^\n]*(?:\n[^\n]*){0,2}/im);
    if (puSection) {
      console.log(`[Regex Parser] PU section found: "${puSection[0].replace(/\n/g, '\\n').substring(0, 150)}"`);
    }
    if (delSection) {
      console.log(`[Regex Parser] DEL section found: "${delSection[0].replace(/\n/g, '\\n').substring(0, 150)}"`);
    }
    
    // Pickup ZIP patterns - order matters, most specific first
    const pickupZipPatterns = [
      /Pickup\s+Zip[\s:]+(\d{5}(?:-\d{4})?)/i,           // "Pickup Zip: 12345"
      /PU\s+Zip[\s:]+(\d{5}(?:-\d{4})?)/i,               // "PU Zip: 12345"
      /Pick\s*up[\s:]+[^,]+,\s*[A-Z]{2}\s+(\d{5}(?:-\d{4})?)/i, // "Pickup: City, ST 12345"
      /Origin\s+Zip[\s:]+(\d{5}(?:-\d{4})?)/i,           // "Origin Zip: 12345"
      /Ship\s+From[\s:]+[^,]+,\s*[A-Z]{2}\s+(\d{5}(?:-\d{4})?)/i, // "Ship From: City, ST 12345"
    ];
    for (const pattern of pickupZipPatterns) {
      const match = body.match(pattern);
      if (match) {
        pickUpZip = match[1].trim();
        console.log(`[Regex Parser] Extracted pickup ZIP from standard pattern: ${pickUpZip}`);
        break;
      }
    }
    
    // If no pickup ZIP found, try multiline format:
    // "PU: 12/24/2024 - 9am-1pm\nHouston, TX 77001"
    if (!pickUpZip) {
      // Look for PU: line followed by City, ST ZIP on next line
      const puMultilinePattern = /PU[\s:]+\d{1,2}\/\d{1,2}\/\d{2,4}[^\n]*\n\s*([^,]+),\s*([A-Z]{2})\s+(\d{5}(?:-\d{4})?)/im;
      const puMatch = body.match(puMultilinePattern);
      if (puMatch) {
        pickUpZip = puMatch[3].trim();
        console.log(`[Regex Parser] Extracted pickup ZIP from multiline format: ${pickUpZip}`);
      }
    }
    
    // If still no pickup ZIP, try looking for ZIP after pickup city/state from subject
    if (!pickUpZip && pickupCity && pickupState) {
      // Look for "City, ST ZIP" pattern anywhere in body
      const cityStateZipPattern = new RegExp(
        pickupCity.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + 
        '[,\\s]+' + pickupState + '\\s+(\\d{5}(?:-\\d{4})?)', 
        'i'
      );
      const cityStateMatch = body.match(cityStateZipPattern);
      if (cityStateMatch) {
        pickUpZip = cityStateMatch[1].trim();
        console.log(`[Regex Parser] Extracted pickup ZIP from city/state match: ${pickUpZip}`);
      }
    }
    
    // Last resort: look for first ZIP code that appears between "PU" and "DEL" sections
    if (!pickUpZip) {
      const puToDel = body.match(/PU[\s:][\s\S]*?(?=DEL[\s:]|$)/im);
      if (puToDel) {
        const zipInPuSection = puToDel[0].match(/\b(\d{5})(?:-\d{4})?\b/);
        if (zipInPuSection) {
          pickUpZip = zipInPuSection[1];
          console.log(`[Regex Parser] Extracted pickup ZIP from PU section scan: ${pickUpZip}`);
        }
      }
    }
    
    // Delivery ZIP patterns
    const deliveryZipPatterns = [
      /Delivery\s+Zip[\s:]+(\d{5}(?:-\d{4})?)/i,         // "Delivery Zip: 67890"
      /DEL\s+Zip[\s:]+(\d{5}(?:-\d{4})?)/i,              // "DEL Zip: 67890"
      /Deliver(?:y)?[\s:]+[^,]+,\s*[A-Z]{2}\s+(\d{5}(?:-\d{4})?)/i, // "Delivery: City, ST 67890"
      /Destination\s+Zip[\s:]+(\d{5}(?:-\d{4})?)/i,      // "Destination Zip: 67890"
      /Ship\s+To[\s:]+[^,]+,\s*[A-Z]{2}\s+(\d{5}(?:-\d{4})?)/i, // "Ship To: City, ST 67890"
    ];
    for (const pattern of deliveryZipPatterns) {
      const match = body.match(pattern);
      if (match) {
        deliverZip = match[1].trim();
        break;
      }
    }
    
    // If no delivery ZIP found, try multiline format:
    // "DEL: 12/25/2024 - Deliver by 5pm\nFort Lauderdale, FL 33315"
    if (!deliverZip) {
      const delMultilinePattern = /DEL[\s:]+\d{1,2}\/\d{1,2}\/\d{2,4}[^\n]*\n\s*([^,]+),\s*([A-Z]{2})\s+(\d{5}(?:-\d{4})?)/im;
      const delMatch = body.match(delMultilinePattern);
      if (delMatch) {
        deliverZip = delMatch[3].trim();
        console.log(`[Regex Parser] Extracted delivery ZIP from multiline format: ${deliverZip}`);
      }
    }

    // Extract pickup and delivery dates (if available separately)
    // Support special values: ASAP, Direct, Today, Now
    let pickupDate: string | undefined;
    let deliveryDate: string | undefined;
    
    // Check for special date keywords (ASAP, Direct, Today, Now) for pickup
    const pickupSpecialPattern = /(?:Pick\s*up|PU|Pickup)[:\s]*(?:date)?[:\s]*(ASAP|Direct|Today|Now|Immediately)/i;
    const pickupSpecialMatch = body.match(pickupSpecialPattern);
    if (pickupSpecialMatch) {
      pickupDate = pickupSpecialMatch[1].toUpperCase();
      console.log(`[Regex Parser] Special pickup date detected: ${pickupDate}`);
    }
    
    // Check for special date keywords for delivery
    const deliverySpecialPattern = /(?:Deliver|DEL|Delivery)[:\s]*(?:date)?[:\s]*(ASAP|Direct|Today|Now|Immediately)/i;
    const deliverySpecialMatch = body.match(deliverySpecialPattern);
    if (deliverySpecialMatch) {
      deliveryDate = deliverySpecialMatch[1].toUpperCase();
      console.log(`[Regex Parser] Special delivery date detected: ${deliveryDate}`);
    }
    
    // Also check for standalone "ASAP" or "Direct" which typically means both pickup and delivery
    if (!pickupDate && !deliveryDate) {
      const standaloneAsapPattern = /\b(ASAP|Direct)\b/i;
      const standaloneMatch = body.match(standaloneAsapPattern);
      if (standaloneMatch) {
        const specialValue = standaloneMatch[1].toUpperCase();
        pickupDate = specialValue;
        deliveryDate = specialValue;
        console.log(`[Regex Parser] Standalone special date detected: ${specialValue} (applied to both pickup/delivery)`);
      }
    }
    
    // If no special dates, try to extract regular dates
    if (!pickupDate || !deliveryDate) {
      const datePattern = /(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})/g;
      const dates = Array.from(body.matchAll(datePattern));
      if (dates.length > 2) { // Skip posted/expires dates
        // First date (after posted/expires) is usually pickup
        if (!pickupDate) {
          const [, month1, day1, year1] = dates[2];
          const fullYear1 = year1.length === 2 ? `20${year1}` : year1;
          pickupDate = `${fullYear1}-${month1.padStart(2, '0')}-${day1.padStart(2, '0')}`;
        }
        
        // Second date is usually delivery
        if (!deliveryDate && dates.length > 3) {
          const [, month2, day2, year2] = dates[3];
          const fullYear2 = year2.length === 2 ? `20${year2}` : year2;
          deliveryDate = `${fullYear2}-${month2.padStart(2, '0')}-${day2.padStart(2, '0')}`;
        }
      }
    }
    
    // Build parsed offer
    // Use truckType from subject line as vehicleRequired if not found in body
    const finalVehicleRequired = vehicleRequired || truckType.trim();
    
    const parsed: ParsedOfferData = {
      pickUpAt: `${pickupCity}, ${pickupState}`,
      pickUpCity: pickupCity.trim(),
      pickUpState: pickupState.trim(),
      pickUpZip: pickUpZip,
      deliverTo: `${deliveryCity}, ${deliveryState}`,
      deliverCity: deliveryCity.trim(),
      deliverState: deliveryState.trim(),
      deliverZip: deliverZip,
      cargoType: truckType.trim(),
      weight: parseInt(weight, 10),
      distance: parseInt(miles, 10), // Distance extracted from subject line
      price,
      dimensions,
      dimensionsLengthIn,
      dimensionsWidthIn,
      dimensionsHeightIn,
      palletCount,
      piecesCount,
      pickupDate,
      pickupTime,
      deliveryDate,
      deliveryTime,
      orderNumber,
      postedAt,
      expiresAt,
      loadType,
      vehicleRequired: finalVehicleRequired,
      isHazmat,
      requiresDockLevel,
      isStackable,
      isCsaFastLoad,
      specialInstructions,
      brokerCompany: brokerCompany.trim(),
      brokerEmail: brokerEmail.trim().toLowerCase(),
      brokerReplyToEmail: replyTo?.trim().toLowerCase(), // Reply-To for threading
      brokerPhone,
      brokerName: brokerName || brokerCompany.trim(),
      status: 'pending'
    };
    
    return parsed;
  } catch (error) {
    console.error('[Regex Parser] Error parsing email:', error);
    return null;
  }
}
