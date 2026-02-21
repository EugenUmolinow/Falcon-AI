# Falcon AI Dispatching & Auto-Bid System - Source Code

**Copyright © 2024 FalconAI L.L.C-FZ**  
**All Rights Reserved.**

Полный исходный код (1,238 строк)

---

## FILE: server/services/auto-dispatch.ts (439 строк) - Dispatch Orchestrator

```typescript
import type { IStorage } from "../storage";
import { ProximityAnalyzer } from "./proximity-analyzer";
import { VehicleMatcher } from "./vehicle-matcher";
import { UnifiedPricingEngine } from "./unified-pricing-engine";
import { AIPricingRecommendations } from "./ai-pricing-recommendations";
import { getGeminiService } from "./gemini-ai-service";
import { sendEmailViaBroker } from "./gmail-send-service";
import { broadcastEvent } from "../websocket-utils";
import type { Offer, Vehicle, Bid } from "@shared/schema";

/**
 * Auto-Dispatch Result
 */
export interface AutoDispatchResult {
  success: boolean;
  offer: Offer;
  matchedVehicles: number;
  bidsCreated: number;
  emailSent: boolean;
  aiInsights?: any;
  errors?: string[];
}

/**
 * Auto-Dispatch Service
 * Orchestrates the complete auto-dispatch workflow:
 * 1. Proximity analysis
 * 2. Vehicle matching
 * 3. Economic calculation
 * 4. AI analysis
 * 5. Bid creation
 * 6. Email sending to broker
 */
export class AutoDispatchService {
  constructor(private storage: IStorage) {}

  /**
   * Execute auto-dispatch workflow for an offer
   * @param offerId - The offer ID to process
   * @param userId - The dispatcher user ID
   * @param customNotes - Optional custom notes for broker email
   * @param organizationId - Organization ID for data isolation
   * @returns Dispatch result
   */
  async dispatchOffer(
    offerId: number,
    userId: number,
    customNotes?: string,
    organizationId?: number | null
  ): Promise<AutoDispatchResult> {
    console.log(`[Auto-Dispatch] Starting workflow for offer #${offerId} (org: ${organizationId || 'shared'})`);
    
    const errors: string[] = [];

    try {
      // Step 1: Get offer details
      const offer = await this.storage.getOffer(offerId);
      if (!offer) {
        throw new Error(`Offer #${offerId} not found`);
      }

      console.log(`[Auto-Dispatch] Processing offer: ${offer.pickupCity} → ${offer.deliveryCity}`);

      // Step 2: Get dispatcher settings (organization-level)
      if (!organizationId) {
        throw new Error("Organization ID is required for dispatch settings");
      }
      
      let settings = await this.storage.getDispatchSettings(organizationId);
      if (!settings) {
        // Create default settings if not exist (Unified Pricing Engine v2.0)
        settings = await this.storage.createDispatchSettings({
          organizationId,
          autoMode: "manual",
          distanceFilterMiles: 200,
          dispatcherMarginPercent: 12.0, // Default 12% dispatcher margin (10-15% range)
          sendEmailImmediately: true,
        });
      }

      console.log(`[Auto-Dispatch] Settings: ${settings.autoMode} mode, ${settings.distanceFilterMiles}mi radius`);

      // Step 3: Get vehicles filtered by organization
      const allVehicles = await this.storage.getVehicles(undefined, undefined, organizationId);
      console.log(`[Auto-Dispatch] Total vehicles in organization fleet: ${allVehicles.length}`);

      // Step 4: Match vehicles using ProximityAnalyzer + VehicleMatcher
      const matchedVehicles = VehicleMatcher.matchVehicles(offer, allVehicles, {
        maxDistanceMiles: settings.distanceFilterMiles,
        excludeOutOfService: true,
        preferAvailable: true,
      });

      console.log(`[Auto-Dispatch] Matched ${matchedVehicles.length} vehicles`);

      if (matchedVehicles.length === 0) {
        return {
          success: false,
          offer,
          matchedVehicles: 0,
          bidsCreated: 0,
          emailSent: false,
          errors: ["No vehicles found matching criteria"],
        };
      }

      // Step 5: Get carrier for bid creation (filtered by organization)
      const carrier = await this.getOrCreateCarrier(userId, organizationId);

      // Step 6: Create bids for ALL matching vehicles
      const bidsCreated: any[] = [];
      const bestVehicle = matchedVehicles[0]; // Track best for email
      let bestPricing;

      for (const vehicle of matchedVehicles) {
        try {
          // Calculate deadhead distance (empty miles to pickup)
          const deadheadMiles = ProximityAnalyzer.calculateDistance(
            vehicle.lat,
            vehicle.lng,
            offer.pickupLat || 0,
            offer.pickupLng || 0
          );

          // Calculate pricing using Unified Pricing Engine v2.0
          const pricing = UnifiedPricingEngine.calculatePriceWithDeadhead(
            offer,
            vehicle,
            deadheadMiles,
            settings.dispatcherMarginPercent
          );

          console.log(
            `[Auto-Dispatch] Vehicle #${vehicle.id}: Our Bid $${pricing.ourBid}, Driver Cost $${pricing.driverCost}, Margin ${pricing.ourMarginPercent}%, Deadhead ${deadheadMiles.toFixed(1)}mi`
          );

          // Track best pricing for AI analysis and email
          if (vehicle.id === bestVehicle.id) {
            bestPricing = pricing;
          }

          // Get AI recommendation for best vehicle only (to save API calls)
          let aiRecommendation = null;
          if (vehicle.id === bestVehicle.id) {
            try {
              aiRecommendation = await AIPricingRecommendations.getRecommendation(
                offer,
                vehicle,
                pricing
              );
              console.log(
                `[Auto-Dispatch] AI Recommendation: $${aiRecommendation.recommendedPrice.toFixed(2)}, Win Probability: ${(aiRecommendation.winProbability * 100).toFixed(0)}%`
              );
            } catch (aiError) {
              console.error('[Auto-Dispatch] AI recommendation failed, using baseline:', aiError);
            }
          }

          // Find driver assigned to this vehicle
          const assignedDriver = await this.storage.getDriverByVehicleId(vehicle.id);
          
          if (assignedDriver) {
            console.log(
              `[Auto-Dispatch] Vehicle #${vehicle.id} has assigned driver: ${assignedDriver.firstName} ${assignedDriver.lastName} (ID: ${assignedDriver.id})`
            );
          }

          // Use AI recommended price if available, otherwise use baseline
          const finalBidPrice = aiRecommendation ? aiRecommendation.recommendedPrice : pricing.ourBid;

          // Create bid for this vehicle with assigned driver
          const bid = await this.storage.createBid({
            offerId: offer.id,
            carrierId: carrier.id,
            userId,
            organizationId,
            price: finalBidPrice,
            brokerPrice: finalBidPrice,
            driverPrice: pricing.driverCost,
            margin: finalBidPrice - pricing.driverCost,
            marginPercent: ((finalBidPrice - pricing.driverCost) / finalBidPrice) * 100,
            assignedVehicleId: vehicle.id,
            assignedDriverId: assignedDriver?.id || null,
            brokerStatus: "pending",
            driverStatus: "pending",
            equipmentType: vehicle.vehicleType,
            notes: customNotes || `Auto-dispatched. Match score: ${vehicle.matchScore}. ${vehicle.matchReasons.join(", ")}.${aiRecommendation ? ` AI Confidence: ${aiRecommendation.confidence}` : ''}`,
            status: "pending",
          });

          // Log pricing audit
          await this.logPricingAudit({
            offerId: offer.id,
            bidId: bid.id,
            vehicleId: vehicle.id,
            userId,
            pricing,
            aiRecommendation,
          });

          bidsCreated.push(bid);
          console.log(`[Auto-Dispatch] ✓ Bid #${bid.id} created for vehicle #${vehicle.id}${assignedDriver ? `, driver: ${assignedDriver.firstName} ${assignedDriver.lastName}` : ''}`);

          // Broadcast WebSocket event if driver is assigned
          if (assignedDriver) {
            broadcastEvent({
              id: 0,
              organizationId: organizationId ?? 1,
              type: 'driver_bid_assigned',
              entityType: 'bid',
              entityId: bid.id,
              userId,
              createdAt: new Date(),
              isArchived: false,
              data: {
                bidId: bid.id,
                offerId: bid.offerId,
                driverId: assignedDriver.id,
                driverName: `${assignedDriver.firstName} ${assignedDriver.lastName}`,
                driverPrice: bid.driverPrice,
                brokerPrice: bid.brokerPrice,
                pickup: `${offer.pickupCity}, ${offer.pickupState}`,
                delivery: `${offer.deliveryCity}, ${offer.deliveryState}`,
              },
            });
            console.log(`[Auto-Dispatch] 📡 WebSocket event sent to driver ${assignedDriver.firstName} ${assignedDriver.lastName}`);
          }
        } catch (error: any) {
          console.error(`[Auto-Dispatch] Failed to create bid for vehicle #${vehicle.id}:`, error.message);
          errors.push(`Bid creation failed for vehicle #${vehicle.id}: ${error.message}`);
        }
      }

      console.log(`[Auto-Dispatch] Created ${bidsCreated.length} bids for ${matchedVehicles.length} vehicles`);

      // Step 7: Send email to broker (if enabled in settings)
      let emailSent = false;
      if (settings.sendEmailImmediately && bidsCreated.length > 0 && offer.brokerId) {
        try {
          const broker = await this.storage.getBroker(offer.brokerId);
          if (broker && broker.email) {
            const bestBid = bidsCreated[0]; // Use first (best) bid
            
            // Build email subject and body
            const subject = `Bid Submission: ${offer.pickupCity}, ${offer.pickupState} → ${offer.deliveryCity}, ${offer.deliveryState}`;
            const body = `
              <div style="font-family: Arial, sans-serif; max-width: 600px;">
                <h2>Load Bid Submission</h2>
                <p>Dear ${broker.contactName || 'Broker'},</p>
                <p>We would like to submit a bid for the following load:</p>
                
                <h3>Load Details:</h3>
                <ul>
                  <li><strong>Pickup:</strong> ${offer.pickupCity}, ${offer.pickupState}</li>
                  <li><strong>Delivery:</strong> ${offer.deliveryCity}, ${offer.deliveryState}</li>
                  <li><strong>Distance:</strong> ${offer.distanceMiles || 0} miles</li>
                  <li><strong>Equipment:</strong> ${offer.equipmentType || 'N/A'}</li>
                  <li><strong>Weight:</strong> ${offer.cargoWeight || 0} lbs</li>
                </ul>
                
                <h3>Our Bid:</h3>
                <p style="font-size: 24px; color: #1976d2; font-weight: bold;">$${bestBid.price.toFixed(2)}</p>
                
                ${customNotes ? `<h3>Additional Notes:</h3><p>${customNotes}</p>` : ''}
                
                <p>We have ${matchedVehicles.length} vehicle(s) available for this load.</p>
                
                <p>Best regards,<br>${carrier.companyName}</p>
              </div>
            `;
            
            console.log(`[Auto-Dispatch] Sending bid email to ${broker.email}...`);
            
            const emailResult = await sendEmailViaBroker({
              userId,
              organizationId,
              toEmail: broker.email,
              subject,
              body,
              offerId: offer.id,
              bidId: bestBid.id,
              brokerId: broker.id,
            });
            
            emailSent = emailResult.success;
            if (emailSent) {
              console.log(`[Auto-Dispatch] ✓ Email sent successfully to ${broker.email}`);
            } else {
              console.error(`[Auto-Dispatch] ✗ Email sending failed: ${emailResult.error}`);
              errors.push(`Email sending failed: ${emailResult.error}`);
            }
          } else {
            console.log(`[Auto-Dispatch] Broker email not found, skipping email`);
          }
        } catch (emailError: any) {
          console.error(`[Auto-Dispatch] Email sending error:`, emailError.message);
          errors.push(`Email sending error: ${emailError.message}`);
        }
      } else {
        const reason = !settings.sendEmailImmediately 
          ? 'disabled in settings' 
          : bidsCreated.length === 0 
            ? 'no bids created' 
            : 'no broker email';
        console.log(`[Auto-Dispatch] Email sending skipped (${reason})`);
      }

      console.log(`[Auto-Dispatch] Workflow complete. Created ${bidsCreated.length} bids, Email sent: ${emailSent}`);

      return {
        success: true,
        offer,
        matchedVehicles: matchedVehicles.length,
        bidsCreated: bidsCreated.length,
        emailSent,
        errors: errors.length > 0 ? errors : undefined,
      };
    } catch (error: any) {
      console.error(`[Auto-Dispatch] Workflow failed:`, error.message);
      
      // Try to get offer for result even if workflow failed
      let offer;
      try {
        offer = await this.storage.getOffer(offerId);
      } catch (e) {
        // Ignore
      }

      return {
        success: false,
        offer: offer!,
        matchedVehicles: 0,
        bidsCreated: 0,
        emailSent: false,
        errors: [error.message, ...errors],
      };
    }
  }

  /**
   * Get or create carrier for user (filtered by organization)
   */
  private async getOrCreateCarrier(userId: number, organizationId?: number | null) {
    const carriers = await this.storage.getCarriers(userId, organizationId);
    
    if (carriers.length > 0) {
      return carriers[0];
    }

    // Create default carrier
    const user = await this.storage.getUser(userId);
    return await this.storage.createCarrier({
      userId,
      organizationId: organizationId || null,
      companyName: user?.companyName || "Falcon AI TMS",
      dotNumber: "123456",
      mcNumber: "MC123456",
      email: user?.email || "dispatch@falconaitms.com",
      phone: "(555) 123-4567",
      status: "active",
    });
  }

  /**
   * Log pricing audit to database
   */
  private async logPricingAudit(params: {
    offerId: number;
    bidId: number;
    vehicleId: number;
    userId: number;
    pricing: any;
    aiRecommendation: any;
  }) {
    try {
      const { offerId, bidId, vehicleId, userId, pricing, aiRecommendation } = params;

      // Get offer for parameters
      const offer = await this.storage.getOffer(offerId);
      if (!offer) return;

      // Get vehicle for parameters
      const vehicle = await this.storage.getVehicle(vehicleId);
      if (!vehicle) return;

      // Create pricing audit record
      await this.storage.createPricingAudit({
        offerId,
        bidId,
        vehicleId,
        userId,
        
        // Input parameters
        distanceMiles: offer.distanceMiles || 0,
        weightLbs: offer.cargoWeight || 0,
        vehicleType: vehicle.vehicleType,
        
        // Special requirements
        isFragile: offer.isFragile || false,
        isRefrigerated: offer.isRefrigerated || false,
        isUrgent: offer.isUrgent || false,
        isHazmat: offer.isHazmat || false,
        
        // Calculated pricing
        marketRate: pricing.breakdown?.marketRate || 0,
        marketRateRange: pricing.breakdown?.marketRateRange || '',
        weightMultiplier: pricing.breakdown?.weightMultiplier || 1.0,
        vehicleMultiplier: pricing.breakdown?.vehicleMultiplier || 1.0,
        specialMultiplier: pricing.breakdown?.specialMultiplier || 1.0,
        appliedSurcharges: JSON.stringify(pricing.breakdown?.appliedSurcharges || []),
        
        calculatedPrice: pricing.breakdown?.calculatedPrice || 0,
        minimumGuarantee: pricing.breakdown?.minimumGuarantee || 0,
        driverCost: pricing.driverCost,
        
        ourMargin: pricing.ourMargin,
        ourMarginPercent: pricing.ourMarginPercent,
        ourBid: pricing.ourBid,
        
        // Flags
        minimumApplied: pricing.minimumApplied || false,
        
        // Metadata
        calculationMethod: 'unified_pricing_engine_v2',
        confidence: aiRecommendation?.confidence || 'MEDIUM',
        
        // AI recommendation (if available)
        aiRecommendedPrice: aiRecommendation?.recommendedPrice || null,
        aiReasoning: aiRecommendation?.reasoning || null,
        aiWinProbability: aiRecommendation?.winProbability || null,
      });

      console.log(`[Auto-Dispatch] ✓ Pricing audit logged for bid #${bidId}`);
    } catch (error: any) {
      console.error(`[Auto-Dispatch] Failed to log pricing audit:`, error.message);
      // Don't throw - audit logging is not critical
    }
  }
}
```

---

## FILE: server/services/unified-pricing-engine.ts (356 строк) - Unified Pricing Engine v2.0

```typescript
/**
 * Unified Pricing Engine v2.0
 * 
 * Экономическая модель:
 * - Рыночные ставки из исторических данных (24,859 бидов)
 * - Минимальные гарантии из брокерской документации
 * - Логика: MAX(market_rate, minimum_guarantee)
 * - Наша диспетчерская маржа: 10-15% (настраиваемая)
 */

import type { Offer, Vehicle } from "@shared/schema";

/**
 * Pricing calculation result with detailed breakdown
 */
export interface PricingResult {
  // Driver cost (what we pay to driver)
  driverCost: number;
  
  // Our bid to broker (driver cost + our margin)
  ourBid: number;
  
  // Our margin
  ourMargin: number;
  ourMarginPercent: number;
  
  // Distance info
  distanceMiles: number;
  effectiveRatePerMile: number;
  
  // Flags
  minimumApplied: boolean;
  
  // Detailed breakdown
  breakdown: PricingBreakdown;
}

/**
 * Detailed breakdown of pricing calculation
 */
export interface PricingBreakdown {
  // Step 1: Market rate
  marketRate: number;
  marketRateRange: string;
  
  // Step 2: Weight multiplier
  weightLbs: number;
  weightMultiplier: number;
  weightRange: string;
  
  // Step 3: Vehicle multiplier
  vehicleType: string;
  vehicleMultiplier: number;
  
  // Step 4: Special requirements multiplier
  specialMultiplier: number;
  appliedSurcharges: string[];
  
  // Step 5: Calculated price
  calculatedPrice: number;
  
  // Step 6: Minimum guarantee
  minimumGuarantee: number;
  
  // Step 7: Final driver cost
  finalDriverCost: number;
  
  // Confidence
  confidence: 'HIGH' | 'MEDIUM' | 'LOW';
  method: string;
}

/**
 * Unified Pricing Engine
 */
export class UnifiedPricingEngine {
  
  /**
   * MARKET RATES (из исторических данных CSV)
   * Основаны на анализе 24,859 реальных бидов
   */
  private static readonly MARKET_RATES = {
    '0-100': 3.49,      // Короткие рейсы дорогие (малый пробег)
    '100-500': 0.98,    // Средние рейсы
    '500-1000': 0.69,   // Длинные рейсы
    '1000+': 0.66,      // Очень длинные рейсы
  };
  
  /**
   * MINIMUM GUARANTEES (из брокерской документации PDF)
   * Защита рентабельности водителей на коротких рейсах
   */
  private static readonly MINIMUM_GUARANTEES: Record<string, number> = {
    'CARGO_VAN': 300,
    'BOX_TRUCK': 350,
    'SMALL_STRAIGHT': 350,
    'LARGE_STRAIGHT': 500,
    'TRACTOR_TRAILER': 500,
    // Aliases
    'CARGO VAN': 300,
    'BOX TRUCK': 350,
    'SMALL STRAIGHT': 350,
    'LARGE STRAIGHT': 500,
    'TRACTOR TRAILER': 500,
  };
  
  /**
   * WEIGHT MULTIPLIERS
   * Корректировка по весу груза
   */
  private static readonly WEIGHT_MULTIPLIERS = [
    { max: 2000, multiplier: 1.00, range: '0-2000 lbs' },
    { max: 4000, multiplier: 1.08, range: '2001-4000 lbs' },
    { max: 8000, multiplier: 1.20, range: '4001-8000 lbs' },
    { max: 15000, multiplier: 1.35, range: '8001-15000 lbs' },
    { max: 25000, multiplier: 1.55, range: '15001-25000 lbs' },
    { max: Infinity, multiplier: 1.80, range: '25000+ lbs' },
  ];
  
  /**
   * VEHICLE TYPE MULTIPLIERS
   * Корректировка по типу транспорта
   */
  private static readonly VEHICLE_MULTIPLIERS: Record<string, number> = {
    'CARGO_VAN': 1.00,
    'BOX_TRUCK': 1.10,
    'SMALL_STRAIGHT': 1.15,
    'LARGE_STRAIGHT': 1.35,
    'TRACTOR_TRAILER': 1.50,
    // Aliases
    'CARGO VAN': 1.00,
    'BOX TRUCK': 1.10,
    'SMALL STRAIGHT': 1.15,
    'LARGE STRAIGHT': 1.35,
    'TRACTOR TRAILER': 1.50,
  };
  
  /**
   * SPECIAL REQUIREMENTS MULTIPLIERS
   * Доплаты за специальные условия
   */
  private static readonly SPECIAL_MULTIPLIERS = {
    fragile: { multiplier: 1.18, label: 'Fragile (+18%)' },
    refrigerated: { multiplier: 1.35, label: 'Refrigerated (+35%)' },
    urgent: { multiplier: 1.45, label: 'Urgent (+45%)' },
    hazmat: { multiplier: 1.28, label: 'Hazmat (+28%)' },
  };
  
  /**
   * DEFAULT MARGIN
   * Наша диспетчерская маржа (можно настроить)
   */
  private static readonly DEFAULT_MARGIN_PERCENT = 12; // 12%
  
  /**
   * Calculate pricing for an offer
   * @param offer - Freight offer
   * @param vehicleType - Vehicle type (optional, can extract from offer)
   * @param customMarginPercent - Custom margin (default: 12%)
   * @returns Complete pricing result
   */
  static calculatePrice(
    offer: Offer,
    vehicleType?: string,
    customMarginPercent?: number
  ): PricingResult {
    
    const marginPercent = customMarginPercent || this.DEFAULT_MARGIN_PERCENT;
    
    // Extract parameters
    const distanceMiles = offer.distanceMiles || 0;
    const weightLbs = offer.weight || 0;
    const vehicle = vehicleType || offer.vehicleRequired || 'CARGO_VAN';
    
    // Step 1: Get market rate based on distance
    const { rate: marketRate, range: marketRateRange } = this.getMarketRate(distanceMiles);
    
    // Step 2: Get weight multiplier
    const { multiplier: weightMultiplier, range: weightRange } = this.getWeightMultiplier(weightLbs);
    
    // Step 3: Get vehicle multiplier
    const vehicleMultiplier = this.getVehicleMultiplier(vehicle);
    
    // Step 4: Get special requirements multiplier
    const { multiplier: specialMultiplier, surcharges } = this.getSpecialMultiplier(offer);
    
    // Step 5: Calculate market price
    const calculatedPrice = distanceMiles * marketRate * weightMultiplier * vehicleMultiplier * specialMultiplier;
    
    // Step 6: Get minimum guarantee
    const minimumGuarantee = this.getMinimumGuarantee(vehicle);
    
    // Step 7: Apply MAX logic (ключевая экономическая логика!)
    const driverCost = Math.max(calculatedPrice, minimumGuarantee);
    const minimumApplied = driverCost === minimumGuarantee;
    
    // Step 8: Calculate our bid with margin
    const ourMargin = driverCost * (marginPercent / 100);
    const ourBid = driverCost + ourMargin;
    
    // Effective rate
    const effectiveRatePerMile = distanceMiles > 0 ? driverCost / distanceMiles : 0;
    
    // Build detailed breakdown
    const breakdown: PricingBreakdown = {
      marketRate,
      marketRateRange,
      weightLbs,
      weightMultiplier,
      weightRange,
      vehicleType: vehicle,
      vehicleMultiplier,
      specialMultiplier,
      appliedSurcharges: surcharges,
      calculatedPrice,
      minimumGuarantee,
      finalDriverCost: driverCost,
      confidence: 'HIGH',
      method: 'unified_pricing_engine_v2',
    };
    
    return {
      driverCost: Math.round(driverCost * 100) / 100,
      ourBid: Math.round(ourBid * 100) / 100,
      ourMargin: Math.round(ourMargin * 100) / 100,
      ourMarginPercent: Math.round(marginPercent * 10) / 10,
      distanceMiles,
      effectiveRatePerMile: Math.round(effectiveRatePerMile * 100) / 100,
      minimumApplied,
      breakdown,
    };
  }
  
  /**
   * Get market rate based on distance range
   */
  private static getMarketRate(miles: number): { rate: number; range: string } {
    if (miles <= 100) {
      return { rate: this.MARKET_RATES['0-100'], range: '0-100 mi' };
    } else if (miles <= 500) {
      return { rate: this.MARKET_RATES['100-500'], range: '100-500 mi' };
    } else if (miles <= 1000) {
      return { rate: this.MARKET_RATES['500-1000'], range: '500-1000 mi' };
    } else {
      return { rate: this.MARKET_RATES['1000+'], range: '1000+ mi' };
    }
  }
  
  /**
   * Get weight multiplier
   */
  private static getWeightMultiplier(weightLbs: number): { multiplier: number; range: string } {
    for (const tier of this.WEIGHT_MULTIPLIERS) {
      if (weightLbs <= tier.max) {
        return { multiplier: tier.multiplier, range: tier.range };
      }
    }
    return { multiplier: 1.80, range: '25000+ lbs' };
  }
  
  /**
   * Get vehicle type multiplier
   */
  private static getVehicleMultiplier(vehicleType: string): number {
    const normalized = vehicleType.toUpperCase().trim();
    return this.VEHICLE_MULTIPLIERS[normalized] || 1.00;
  }
  
  /**
   * Get special requirements multiplier
   */
  private static getSpecialMultiplier(offer: Offer): { multiplier: number; surcharges: string[] } {
    let multiplier = 1.0;
    const surcharges: string[] = [];
    
    if (offer.isFragile) {
      multiplier *= this.SPECIAL_MULTIPLIERS.fragile.multiplier;
      surcharges.push(this.SPECIAL_MULTIPLIERS.fragile.label);
    }
    
    if (offer.isRefrigerated) {
      multiplier *= this.SPECIAL_MULTIPLIERS.refrigerated.multiplier;
      surcharges.push(this.SPECIAL_MULTIPLIERS.refrigerated.label);
    }
    
    if (offer.isUrgent) {
      multiplier *= this.SPECIAL_MULTIPLIERS.urgent.multiplier;
      surcharges.push(this.SPECIAL_MULTIPLIERS.urgent.label);
    }
    
    if (offer.isHazmat) {
      multiplier *= this.SPECIAL_MULTIPLIERS.hazmat.multiplier;
      surcharges.push(this.SPECIAL_MULTIPLIERS.hazmat.label);
    }
    
    return { multiplier, surcharges };
  }
  
  /**
   * Get minimum guarantee for vehicle type
   */
  private static getMinimumGuarantee(vehicleType: string): number {
    const normalized = vehicleType.toUpperCase().trim();
    return this.MINIMUM_GUARANTEES[normalized] || 300;
  }
  
  /**
   * Calculate pricing with deadhead (for auto-dispatch)
   * @param offer - Freight offer
   * @param vehicle - Assigned vehicle
   * @param deadheadMiles - Empty miles to pickup (if known)
   * @param customMarginPercent - Custom margin
   */
  static calculatePriceWithDeadhead(
    offer: Offer,
    vehicle: Vehicle,
    deadheadMiles?: number,
    customMarginPercent?: number
  ): PricingResult & { deadheadCost: number; deliveryCost: number } {
    
    const marginPercent = customMarginPercent || this.DEFAULT_MARGIN_PERCENT;
    
    // Calculate delivery cost (loaded miles)
    const deliveryResult = this.calculatePrice(offer, vehicle.vehicleType, 0); // 0% margin for intermediate calculation
    const deliveryCost = deliveryResult.driverCost;
    
    // Calculate deadhead cost if provided
    let deadheadCost = 0;
    if (deadheadMiles && deadheadMiles > 0) {
      const { rate } = this.getMarketRate(deadheadMiles);
      const vehicleMult = this.getVehicleMultiplier(vehicle.vehicleType);
      deadheadCost = deadheadMiles * rate * vehicleMult;
    }
    
    // Total driver cost
    const totalDriverCost = deliveryCost + deadheadCost;
    
    // Apply margin
    const ourMargin = totalDriverCost * (marginPercent / 100);
    const ourBid = totalDriverCost + ourMargin;
    
    const totalMiles = (offer.distanceMiles || 0) + (deadheadMiles || 0);
    const effectiveRate = totalMiles > 0 ? totalDriverCost / totalMiles : 0;
    
    return {
      ...deliveryResult,
      driverCost: Math.round(totalDriverCost * 100) / 100,
      ourBid: Math.round(ourBid * 100) / 100,
      ourMargin: Math.round(ourMargin * 100) / 100,
      ourMarginPercent: Math.round(marginPercent * 10) / 10,
      effectiveRatePerMile: Math.round(effectiveRate * 100) / 100,
      deadheadCost: Math.round(deadheadCost * 100) / 100,
      deliveryCost: Math.round(deliveryCost * 100) / 100,
    };
  }
}
```

---

## FILE: server/services/economic-calculator.ts (317 строк) - Economic Analysis

```typescript
import type { Offer, Vehicle } from "@shared/schema";
import { calculateDistance } from "./proximity-analyzer";
import axios from "axios";

/**
 * Pricing from external Carrier Pricing Engine API
 */
export interface PricingRecommendation {
  baseRate: number; // Base cost for delivery
  deadheadCost: number; // Cost of empty miles to pickup
  totalCost: number; // deadheadCost + baseRate
  brokerPrice: number; // Price to quote to broker (with margin)
  driverPrice: number; // Price to pay driver
  margin: number; // Profit margin in dollars
  marginPercent: number; // Profit margin as percentage
  distanceMiles: number; // Total delivery distance
  deadheadMiles: number; // Empty miles to pickup
}

/**
 * Carrier Pricing Engine API Response
 */
interface CarrierPricingResponse {
  vehicle_type: string;
  distance: number;
  base_rate_per_mile: number;
  estimated_cost: number;
  service_modifiers: {
    refrigeration?: number;
    urgent?: number;
    fragile?: number;
    hazmat?: number;
  };
  total_cost: number;
}

/**
 * Economic Calculator Service
 * Calculates economically viable bids using Carrier Pricing Engine
 * Computes deadhead costs, delivery costs, and profit margins
 */
export class EconomicCalculator {
  private static readonly PRICING_API_URL = process.env.CARRIER_PRICING_API_URL || 
    "https://carrier-pricing-engine.replit.app/api/pricing";
  
  private static readonly DEFAULT_MARGIN_PERCENT = 5.0; // 5% minimum margin
  
  /**
   * Calculate complete pricing for an offer with a specific vehicle
   * @param offer - The freight offer
   * @param vehicle - The assigned vehicle
   * @param customMarginPercent - Custom margin percentage (default: 5%)
   * @returns Complete pricing recommendation
   */
  static async calculatePricing(
    offer: Offer,
    vehicle: Vehicle,
    customMarginPercent: number = this.DEFAULT_MARGIN_PERCENT
  ): Promise<PricingRecommendation> {
    console.log(`[Economic Calculator] Calculating pricing for offer #${offer.id} with vehicle #${vehicle.id}`);

    // Calculate distances
    const deadheadMiles = this.calculateDeadheadDistance(offer, vehicle);
    const deliveryMiles = this.calculateDeliveryDistance(offer);

    console.log(`[Economic Calculator] Deadhead: ${deadheadMiles}mi, Delivery: ${deliveryMiles}mi`);

    // Get pricing from Carrier Pricing Engine for delivery
    const deliveryCost = await this.getCarrierPricing(offer, vehicle, deliveryMiles);
    
    // Get pricing for deadhead (empty miles)
    const deadheadCost = await this.getCarrierPricing(offer, vehicle, deadheadMiles, true);

    const totalCost = deadheadCost + deliveryCost;

    // Calculate broker price with margin
    const brokerPrice = totalCost * (1 + customMarginPercent / 100);

    // Calculate driver price (original offer price - 5%, or use our delivery cost)
    let driverPrice: number;
    if (offer.price) {
      // Use original broker offer price minus 5%
      driverPrice = offer.price * 0.95;
    } else {
      // Fallback: use our total cost
      driverPrice = totalCost;
    }

    const margin = brokerPrice - driverPrice;
    const marginPercent = (margin / brokerPrice) * 100;

    console.log(
      `[Economic Calculator] Broker: $${brokerPrice.toFixed(2)}, Driver: $${driverPrice.toFixed(2)}, Margin: ${marginPercent.toFixed(1)}%`
    );

    return {
      baseRate: deliveryCost,
      deadheadCost,
      totalCost,
      brokerPrice: Math.round(brokerPrice * 100) / 100,
      driverPrice: Math.round(driverPrice * 100) / 100,
      margin: Math.round(margin * 100) / 100,
      marginPercent: Math.round(marginPercent * 10) / 10,
      distanceMiles: deliveryMiles,
      deadheadMiles,
    };
  }

  /**
   * Get pricing recommendation from external Carrier Pricing Engine API
   */
  private static async getCarrierPricing(
    offer: Offer,
    vehicle: Vehicle,
    distanceMiles: number,
    isDeadhead: boolean = false
  ): Promise<number> {
    try {
      // Map vehicle types to API format
      const vehicleTypeMap: Record<string, string> = {
        "cargo_van": "cargo_van",
        "small_straight": "box_truck",
        "large_straight": "box_truck",
        "tractor_trailer": "tractor",
        "refrigerated": "box_truck",
        "flatbed": "tractor",
      };

      const vehicleType = vehicleTypeMap[vehicle.vehicleType.toLowerCase()] || "cargo_van";

      // Build request payload
      const payload = {
        vehicle_type: vehicleType,
        distance: distanceMiles,
        services: {
          refrigeration: offer.isRefrigerated && !isDeadhead,
          urgent: offer.isUrgent && !isDeadhead,
          fragile: offer.isFragile && !isDeadhead,
          hazmat: offer.isHazmat && !isDeadhead,
        },
      };

      console.log(`[Pricing API] Request:`, payload);

      const response = await axios.post<CarrierPricingResponse>(
        this.PRICING_API_URL,
        payload,
        { timeout: 5000 }
      );

      const cost = response.data.total_cost;
      console.log(
        `[Pricing API] ${isDeadhead ? "Deadhead" : "Delivery"} cost: $${cost.toFixed(2)}`
      );

      return cost;
    } catch (error: any) {
      console.error(`[Pricing API] Error:`, error.message);
      
      // Fallback to simple calculation if API fails
      return this.calculateFallbackPricing(vehicle, distanceMiles, offer, isDeadhead);
    }
  }

  /**
   * Get weight multiplier based on cargo weight
   * Per Carrier Pricing Engine documentation
   */
  private static getWeightMultiplier(weightLbs: number): number {
    if (weightLbs <= 2000) return 1.0;
    if (weightLbs <= 4000) return 1.08; // +8%
    if (weightLbs <= 8000) return 1.20; // +20%
    if (weightLbs <= 15000) return 1.35; // +35%
    if (weightLbs <= 25000) return 1.55; // +55%
    return 1.80; // +80% for >25,000 lbs
  }

  /**
   * Fallback pricing calculation if Carrier Pricing Engine API is unavailable
   * Based on Carrier Pricing Engine documentation
   * Includes: base rates, weight multipliers, distance discounts, service modifiers, minimum payment
   */
  private static calculateFallbackPricing(
    vehicle: Vehicle,
    distanceMiles: number,
    offer: Offer,
    isDeadhead: boolean
  ): number {
    console.log(`[Economic Calculator] Using fallback pricing`);

    // Base rates per mile by vehicle type (from Carrier Pricing Engine documentation)
    const baseRates: Record<string, number> = {
      "cargo_van": 1.20,
      "box_truck": 1.20,
      "small_straight": 1.40,
      "large_straight": 1.70,
      "tractor_trailer": 2.10,
      "refrigerated": 1.40, // Treat as small_straight
      "flatbed": 2.10, // Treat as tractor
    };

    // Minimum guaranteed payment by vehicle type
    const minimumPayment: Record<string, number> = {
      "cargo_van": 500,
      "box_truck": 700,
      "small_straight": 700,
      "large_straight": 900,
      "tractor_trailer": 950,
      "refrigerated": 700,
      "flatbed": 950,
    };

    const vehicleType = vehicle.vehicleType.toLowerCase();
    const baseRate = baseRates[vehicleType] || 1.20;
    const minPayment = minimumPayment[vehicleType] || 500;

    // Apply weight multiplier (only for loaded miles)
    const weight = offer.cargoWeight || 3500;
    const weightMultiplier = !isDeadhead ? this.getWeightMultiplier(weight) : 1.0;
    let adjustedRate = baseRate * weightMultiplier;

    // Apply distance discount for long routes
    let distanceMultiplier = 1.0;
    if (distanceMiles > 1000) {
      distanceMultiplier = 0.92; // -8% for >1000 miles
    } else if (distanceMiles > 500) {
      distanceMultiplier = 0.96; // -4% for >500 miles
    }
    adjustedRate *= distanceMultiplier;

    // Calculate base price
    let basePrice = distanceMiles * adjustedRate;

    // Apply minimum payment guarantee (only for loaded miles, not deadhead)
    if (!isDeadhead && basePrice < minPayment) {
      basePrice = minPayment;
    }

    // Apply service modifiers (only for loaded miles)
    let finalPrice = basePrice;
    if (!isDeadhead) {
      if (offer.isRefrigerated) finalPrice *= 1.35; // +35%
      if (offer.isUrgent) finalPrice *= 1.45; // +45%
      if (offer.isFragile) finalPrice *= 1.18; // +18%
      if (offer.isHazmat) finalPrice *= 1.28; // +28%
    }

    return Math.round(finalPrice * 100) / 100;
  }

  /**
   * Calculate deadhead distance (empty miles from vehicle to pickup)
   */
  private static calculateDeadheadDistance(offer: Offer, vehicle: Vehicle): number {
    if (!offer.pickupLat || !offer.pickupLng) {
      return 0;
    }

    return calculateDistance(
      vehicle.lat,
      vehicle.lng,
      offer.pickupLat,
      offer.pickupLng
    );
  }

  /**
   * Calculate delivery distance (pickup to delivery)
   */
  private static calculateDeliveryDistance(offer: Offer): number {
    if (!offer.pickupLat || !offer.pickupLng || !offer.deliveryLat || !offer.deliveryLng) {
      // Fallback: use approximate distance if coordinates missing
      return 500; // Default 500 miles
    }

    return calculateDistance(
      offer.pickupLat,
      offer.pickupLng,
      offer.deliveryLat,
      offer.deliveryLng
    );
  }

  /**
   * Validate if a bid is economically viable
   * @param pricing - Pricing recommendation
   * @param minMarginPercent - Minimum acceptable margin percentage
   * @returns true if viable, false otherwise
   */
  static isEconomicallyViable(
    pricing: PricingRecommendation,
    minMarginPercent: number = this.DEFAULT_MARGIN_PERCENT
  ): boolean {
    return pricing.marginPercent >= minMarginPercent;
  }

  /**
   * Adjust pricing to meet minimum margin requirement
   * @param pricing - Current pricing
   * @param targetMarginPercent - Target margin percentage
   * @returns Adjusted pricing
   */
  static adjustToTargetMargin(
    pricing: PricingRecommendation,
    targetMarginPercent: number
  ): PricingRecommendation {
    const newBrokerPrice = pricing.driverPrice / (1 - targetMarginPercent / 100);
    const newMargin = newBrokerPrice - pricing.driverPrice;

    return {
      ...pricing,
      brokerPrice: Math.round(newBrokerPrice * 100) / 100,
      margin: Math.round(newMargin * 100) / 100,
      marginPercent: targetMarginPercent,
    };
  }
}
```

---

## FILE: server/services/proximity-analyzer.ts (126 строк) - Haversine Formula

```typescript
import type { Vehicle, Offer } from "@shared/schema";

/**
 * Haversine formula to calculate distance between two GPS coordinates
 * Returns distance in miles
 */
export function calculateDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 3959; // Earth's radius in miles
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
    Math.cos(toRad(lat2)) *
    Math.sin(dLng / 2) *
    Math.sin(dLng / 2);
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;
  
  return Math.round(distance * 10) / 10; // Round to 1 decimal place
}

function toRad(degrees: number): number {
  return degrees * (Math.PI / 180);
}

export interface VehicleWithDistance extends Vehicle {
  distanceToPickup: number;
}

/**
 * Proximity Analyzer Service
 * Calculates distances from offer pickup location to all vehicles
 * and filters by maximum distance radius
 */
export class ProximityAnalyzer {
  /**
   * Analyze vehicles proximity to offer pickup location
   * @param offer - The freight offer with pickup coordinates
   * @param vehicles - All available vehicles
   * @param maxDistanceMiles - Maximum distance filter (default: 200 miles)
   * @returns Vehicles within radius, sorted by distance (closest first)
   */
  static analyzeProximity(
    offer: Offer,
    vehicles: Vehicle[],
    maxDistanceMiles: number = 200
  ): VehicleWithDistance[] {
    // Validate offer has pickup coordinates
    if (!offer.pickupLat || !offer.pickupLng) {
      console.warn(`[Proximity Analyzer] Offer #${offer.id} missing pickup coordinates`);
      return [];
    }

    // Calculate distance for each vehicle
    const vehiclesWithDistance: VehicleWithDistance[] = vehicles.map(vehicle => ({
      ...vehicle,
      distanceToPickup: calculateDistance(
        offer.pickupLat!,
        offer.pickupLng!,
        vehicle.lat,
        vehicle.lng
      ),
    }));

    // Filter by max distance and sort by distance (closest first)
    const filtered = vehiclesWithDistance
      .filter(v => v.distanceToPickup <= maxDistanceMiles)
      .sort((a, b) => a.distanceToPickup - b.distanceToPickup);

    console.log(
      `[Proximity Analyzer] Offer #${offer.id}: Found ${filtered.length}/${vehicles.length} vehicles within ${maxDistanceMiles} miles`
    );

    return filtered;
  }

  /**
   * Find the nearest vehicle to an offer pickup location
   * @param offer - The freight offer with pickup coordinates
   * @param vehicles - All available vehicles
   * @returns Nearest vehicle with distance, or null if no vehicles available
   */
  static findNearestVehicle(
    offer: Offer,
    vehicles: Vehicle[]
  ): VehicleWithDistance | null {
    if (!offer.pickupLat || !offer.pickupLng || vehicles.length === 0) {
      return null;
    }

    const vehiclesWithDistance = vehicles.map(vehicle => ({
      ...vehicle,
      distanceToPickup: calculateDistance(
        offer.pickupLat!,
        offer.pickupLng!,
        vehicle.lat,
        vehicle.lng
      ),
    }));

    // Find minimum distance
    const nearest = vehiclesWithDistance.reduce((min, current) =>
      current.distanceToPickup < min.distanceToPickup ? current : min
    );

    return nearest;
  }

  /**
   * Calculate distance between two coordinates (helper function)
   * @param lat1 - Latitude of first point
   * @param lng1 - Longitude of first point
   * @param lat2 - Latitude of second point
   * @param lng2 - Longitude of second point
   * @returns Distance in miles
   */
  static calculateDistance = calculateDistance;
}
```

---

**Итого:** 1,238 строк кода  
**Язык:** TypeScript 5.0+  
**Лицензия:** Proprietary  
**Правообладатель:** FalconAI L.L.C-FZ, Dubai, U.A.E.
