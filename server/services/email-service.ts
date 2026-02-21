import type { Offer, Broker, Bid } from "@shared/schema";
import type { PricingRecommendation } from "./economic-calculator";
import { sendBidEmailToBroker } from "./gmail-send-service";

/**
 * Email template data for broker bid notification
 */
export interface BrokerEmailData {
  brokerName: string;
  brokerEmail: string;
  offerDetails: {
    origin: string;
    destination: string;
    pickupDate?: string;
    deliveryDate?: string;
    cargoType: string;
    weight?: number;
    distance: number;
  };
  bidDetails: {
    price: number;
    vehicleType: string;
    eta: string;
    driverName?: string;
  };
  companyInfo: {
    name: string;
    phone: string;
    email: string;
  };
}

/**
 * Email Service
 * Handles email sending to brokers for bid notifications
 * Prepared for SendGrid integration
 */
export class EmailService {
  private static readonly FROM_EMAIL = process.env.SMTP_FROM_EMAIL || "dispatch@falconaitms.com";
  private static readonly FROM_NAME = process.env.SMTP_FROM_NAME || "Falcon AI TMS";
  private static readonly COMPANY_PHONE = process.env.COMPANY_PHONE || "(555) 123-4567";

  /**
   * Send bid notification email to broker via Gmail API
   * @param broker - Broker information
   * @param offer - The freight offer
   * @param pricing - Calculated pricing recommendation
   * @param customMessage - Optional custom message/notes from dispatcher
   * @param userId - User ID for Gmail authentication
   * @param organizationId - Organization ID for multi-tenant support
   * @param bidId - Bid ID to link the message
   * @returns true if email sent successfully
   */
  static async sendBidToBroker(
    broker: Broker,
    offer: Offer,
    pricing: PricingRecommendation,
    customMessage?: string,
    userId: number = 1,
    organizationId?: number | null,
    bidId?: number
  ): Promise<boolean> {
    console.log(`[Email Service] Sending bid to broker via Gmail: ${broker.email}`);

    try {
      // Send email via Gmail API and save to broker_messages
      const result = await sendBidEmailToBroker({
        userId,
        organizationId: organizationId || null,
        bidId,
        brokerId: broker.id,
        brokerEmail: broker.email,
        brokerName: broker.name || undefined,
        offerDetails: {
          pickupCity: offer.pickupCity || "Unknown",
          pickupState: offer.pickupState || "",
          deliveryCity: offer.deliveryCity || "Unknown",
          deliveryState: offer.deliveryState || "",
          cargoDescription: offer.cargoDescription || undefined,
          distanceMiles: pricing.distanceMiles,
          pickupLat: offer.pickupLat || undefined,
          pickupLng: offer.pickupLng || undefined,
          originalSubject: offer.originalSubject || null, // For Gmail threading
          orderNumber: offer.orderNumber || null, // Broker's load ID for email text
          weight: offer.cargoWeight || null, // Cargo weight in lbs
          equipment: offer.vehicleRequired || offer.loadType || null, // Equipment type
          dims: offer.cargoDimensions || null, // Cargo dimensions
        },
        bidDetails: {
          brokerPrice: pricing.brokerPrice,
          vehicleType: offer.vehicleRequired || undefined,
          notes: customMessage,
          assignedVehicleId: undefined, // Will be set by caller if available
        },
        inReplyTo: offer.gmailMessageId || null, // Thread with original offer email
      });

      if (result.success) {
        console.log(`[Email Service] ✓ Email sent successfully to ${broker.email}, Gmail ID: ${result.messageId}`);
        return true;
      } else {
        console.error(`[Email Service] ✗ Failed to send email: ${result.error}`);
        return false;
      }
    } catch (error: any) {
      console.error(`[Email Service] ✗ Failed to send email to ${broker.email}:`, error.message);
      return false;
    }
  }

  /**
   * Prepare email data from offer and pricing
   */
  private static prepareBrokerEmailData(
    broker: Broker,
    offer: Offer,
    pricing: PricingRecommendation
  ): BrokerEmailData {
    const origin = `${offer.pickupCity || "Unknown"}, ${offer.pickupState || ""}`;
    const destination = `${offer.deliveryCity || "Unknown"}, ${offer.deliveryState || ""}`;

    return {
      brokerName: broker.name || "Valued Partner",
      brokerEmail: broker.email,
      offerDetails: {
        origin,
        destination,
        pickupDate: offer.pickupDate?.toLocaleDateString(),
        deliveryDate: offer.deliveryDate?.toLocaleDateString(),
        cargoType: offer.loadType || offer.vehicleRequired || "Standard",
        weight: offer.cargoWeight || undefined,
        distance: pricing.distanceMiles,
      },
      bidDetails: {
        price: pricing.brokerPrice,
        vehicleType: offer.vehicleRequired || "Standard",
        eta: this.calculateETA(pricing.distanceMiles),
        driverName: undefined, // Will be filled when driver is assigned
      },
      companyInfo: {
        name: this.FROM_NAME,
        phone: this.COMPANY_PHONE,
        email: this.FROM_EMAIL,
      },
    };
  }

  /**
   * Generate professional email template for broker bid
   */
  static generateBrokerEmailTemplate(
    data: BrokerEmailData,
    customMessage?: string
  ): string {
    const template = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: #1e40af; color: white; padding: 20px; border-radius: 8px 8px 0 0; }
    .content { background: #f9fafb; padding: 20px; border: 1px solid #e5e7eb; }
    .details { background: white; padding: 15px; margin: 15px 0; border-radius: 6px; border-left: 4px solid #1e40af; }
    .price { font-size: 24px; font-weight: bold; color: #1e40af; margin: 10px 0; }
    .footer { background: #f3f4f6; padding: 15px; text-align: center; font-size: 12px; color: #6b7280; border-radius: 0 0 8px 8px; }
    table { width: 100%; border-collapse: collapse; }
    td { padding: 8px 0; }
    .label { font-weight: bold; width: 40%; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h2 style="margin: 0;">🚛 New Bid for Your Load</h2>
      <p style="margin: 5px 0 0 0; opacity: 0.9;">${data.companyInfo.name}</p>
    </div>
    
    <div class="content">
      <p>Dear ${data.brokerName},</p>
      
      <p>We can cover your load from <strong>${data.offerDetails.origin}</strong> to <strong>${data.offerDetails.destination}</strong>.</p>
      
      ${customMessage ? `<div class="details"><p><strong>Note:</strong> ${customMessage}</p></div>` : ""}
      
      <div class="details">
        <h3 style="margin-top: 0;">📦 Load Details</h3>
        <table>
          <tr>
            <td class="label">Origin:</td>
            <td>${data.offerDetails.origin}</td>
          </tr>
          <tr>
            <td class="label">Destination:</td>
            <td>${data.offerDetails.destination}</td>
          </tr>
          <tr>
            <td class="label">Distance:</td>
            <td>${Math.round(data.offerDetails.distance || 0)} miles</td>
          </tr>
          ${data.offerDetails.pickupDate ? `
          <tr>
            <td class="label">Pickup Date:</td>
            <td>${data.offerDetails.pickupDate}</td>
          </tr>
          ` : ""}
          ${data.offerDetails.deliveryDate ? `
          <tr>
            <td class="label">Delivery Date:</td>
            <td>${data.offerDetails.deliveryDate}</td>
          </tr>
          ` : ""}
          <tr>
            <td class="label">Cargo Type:</td>
            <td>${data.offerDetails.cargoType}</td>
          </tr>
          ${data.offerDetails.weight ? `
          <tr>
            <td class="label">Weight:</td>
            <td>${data.offerDetails.weight} lbs</td>
          </tr>
          ` : ""}
        </table>
      </div>
      
      <div class="details">
        <h3 style="margin-top: 0;">💰 Our Offer</h3>
        <div class="price">$${data.bidDetails.price.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
        <table>
          <tr>
            <td class="label">Vehicle Type:</td>
            <td>${data.bidDetails.vehicleType}</td>
          </tr>
          <tr>
            <td class="label">Estimated Transit:</td>
            <td>${data.bidDetails.eta}</td>
          </tr>
        </table>
      </div>
      
      <p>We're ready to move immediately. Please confirm if you'd like to proceed with this rate.</p>
      
      <p>Best regards,<br>
      <strong>${data.companyInfo.name}</strong><br>
      ${data.companyInfo.phone}<br>
      ${data.companyInfo.email}</p>
    </div>
    
    <div class="footer">
      <p>This is an automated bid notification from ${data.companyInfo.name}.<br>
      To respond, please reply to this email or call us at ${data.companyInfo.phone}.</p>
    </div>
  </div>
</body>
</html>
    `.trim();

    return template;
  }

  /**
   * Generate plain text version of email (for accessibility)
   */
  static generatePlainTextEmail(data: BrokerEmailData, customMessage?: string): string {
    let text = `NEW BID FOR YOUR LOAD\n`;
    text += `${data.companyInfo.name}\n`;
    text += `${"=".repeat(50)}\n\n`;
    text += `Dear ${data.brokerName},\n\n`;
    text += `We can cover your load from ${data.offerDetails.origin} to ${data.offerDetails.destination}.\n\n`;
    
    if (customMessage) {
      text += `NOTE: ${customMessage}\n\n`;
    }
    
    text += `LOAD DETAILS:\n`;
    text += `- Origin: ${data.offerDetails.origin}\n`;
    text += `- Destination: ${data.offerDetails.destination}\n`;
    text += `- Distance: ${data.offerDetails.distance} miles\n`;
    if (data.offerDetails.pickupDate) text += `- Pickup Date: ${data.offerDetails.pickupDate}\n`;
    if (data.offerDetails.deliveryDate) text += `- Delivery Date: ${data.offerDetails.deliveryDate}\n`;
    text += `- Cargo Type: ${data.offerDetails.cargoType}\n`;
    if (data.offerDetails.weight) text += `- Weight: ${data.offerDetails.weight} lbs\n`;
    
    text += `\nOUR OFFER:\n`;
    text += `- Price: $${data.bidDetails.price.toFixed(2)}\n`;
    text += `- Vehicle Type: ${data.bidDetails.vehicleType}\n`;
    text += `- Estimated Transit: ${data.bidDetails.eta}\n\n`;
    
    text += `We're ready to move immediately. Please confirm if you'd like to proceed with this rate.\n\n`;
    text += `Best regards,\n`;
    text += `${data.companyInfo.name}\n`;
    text += `${data.companyInfo.phone}\n`;
    text += `${data.companyInfo.email}\n`;
    
    return text;
  }

  /**
   * Calculate estimated ETA based on distance
   */
  private static calculateETA(distanceMiles: number): string {
    // Average speed: 50 mph including rest stops
    const hours = distanceMiles / 50;
    
    if (hours < 24) {
      return `${Math.ceil(hours)} hours`;
    } else {
      const days = Math.ceil(hours / 24);
      return `${days} ${days === 1 ? "day" : "days"}`;
    }
  }

  /**
   * Send email via SMTP (placeholder for SendGrid integration)
   * TODO: Replace with actual SendGrid API call
   */
  private static async sendEmailViaSMTP(
    to: string,
    subject: string,
    htmlContent: string
  ): Promise<void> {
    // Placeholder for SendGrid integration
    console.log(`[Email Service] SMTP Placeholder - Would send email to: ${to}`);
    console.log(`[Email Service] Subject: ${subject}`);
    console.log(`[Email Service] Content length: ${htmlContent.length} chars`);

    // TODO: When SendGrid connector is set up, replace with:
    /*
    const sgMail = require('@sendgrid/mail');
    sgMail.setApiKey(process.env.SENDGRID_API_KEY);
    
    const msg = {
      to,
      from: this.FROM_EMAIL,
      subject,
      html: htmlContent,
      text: this.generatePlainTextEmail(...), // Add plain text version
    };
    
    await sgMail.send(msg);
    */

    // Simulate async operation
    await new Promise(resolve => setTimeout(resolve, 100));
  }
}
