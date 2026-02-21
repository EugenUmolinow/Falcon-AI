import type { IStorage } from "../storage";
import { ProximityAnalyzer } from "./proximity-analyzer";
import { VehicleMatcher } from "./vehicle-matcher";
import { UnifiedPricingEngine, PricingContext } from "./unified-pricing-engine";
import { AIPricingRecommendations } from "./ai-pricing-recommendations";
import { getGeminiService } from "./gemini-ai-service";
import { sendEmailViaBroker } from "./gmail-send-service";
import { broadcastEvent } from "../websocket-utils";
import { generateDispatchContextAnalysis } from "./dispatch-context-analyzer";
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

      // Step 3.1: Filter out vehicles with unavailable units or inactive drivers
      const units = await this.storage.getUnits(organizationId);
      const drivers = await this.storage.getDrivers({ organizationId });
      
      // Create lookup maps for quick access
      const unitMap = new Map(units.map(u => [u.id, u]));
      const driverMap = new Map(drivers.map(d => [d.id, d]));
      
      // Filter vehicles: only include if unit is available AND driver is active
      const availableVehicles = allVehicles.filter(vehicle => {
        // Check unit status via vehicle.currentUnitId
        if (vehicle.currentUnitId) {
          const unit = unitMap.get(vehicle.currentUnitId);
          if (unit && unit.status === 'not_available') {
            return false; // Unit is not available
          }
          // Check driver status via unit.currentDriverId
          // Allow drivers with 'active' or 'available' status for bidding
          if (unit && unit.currentDriverId) {
            const driver = driverMap.get(unit.currentDriverId);
            if (driver && driver.status !== 'active' && driver.status !== 'available') {
              return false; // Driver is not active or available
            }
          }
        }
        return true; // Vehicle is available for dispatch
      });
      
      console.log(`[Auto-Dispatch] Available vehicles after unit/driver filter: ${availableVehicles.length}/${allVehicles.length}`);

      // Step 4: Match vehicles using ProximityAnalyzer + VehicleMatcher
      const matchedVehicles = VehicleMatcher.matchVehicles(offer, availableVehicles, {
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

      // Step 6: Create bids for TOP 5 best matching vehicles (prevents flooding with hundreds of bids)
      const MAX_BIDS_PER_OFFER = 5;
      const topVehicles = matchedVehicles.slice(0, MAX_BIDS_PER_OFFER);
      console.log(`[Auto-Dispatch] Creating bids for top ${topVehicles.length} vehicles (limit: ${MAX_BIDS_PER_OFFER})`);
      
      const bidsCreated: any[] = [];
      const bestVehicle = topVehicles[0]; // Track best for email
      let bestPricing;

      for (const vehicle of topVehicles) {
        try {
          // Calculate deadhead distance (empty miles to pickup)
          const deadheadMiles = ProximityAnalyzer.calculateDistance(
            vehicle.lat,
            vehicle.lng,
            offer.pickupLat || 0,
            offer.pickupLng || 0
          );

          // Find driver assigned to this vehicle (needed for context)
          const assignedDriverForContext = await this.storage.getDriverByVehicleId(vehicle.id);
          
          // Build pricing context with vehicle + driver for v2.1 multipliers
          const pricingContext: PricingContext = {
            vehicle: {
              size: vehicle.size,
              payloadLbs: vehicle.payloadLbs,
              isDockHigh: vehicle.isDockHigh,
              speedMph: vehicle.speedMph,
            },
            driver: assignedDriverForContext ? {
              driverType: assignedDriverForContext.driverType,
              driverNotes: assignedDriverForContext.driverNotes,
            } : undefined,
          };
          
          // Calculate pricing using Unified Pricing Engine v2.1 with context
          const pricing = UnifiedPricingEngine.calculatePriceWithDeadhead(
            offer,
            vehicle,
            deadheadMiles,
            settings.dispatcherMarginPercent,
            pricingContext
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

          // Use driver already fetched for pricing context
          const assignedDriver = assignedDriverForContext;
          
          if (assignedDriver) {
            console.log(
              `[Auto-Dispatch] Vehicle #${vehicle.id} has assigned driver: ${assignedDriver.firstName} ${assignedDriver.lastName} (ID: ${assignedDriver.id}), Type: ${assignedDriver.driverType || 'solo'}`
            );
          }

          // Use AI recommended price if available, otherwise use baseline
          const finalBidPrice = aiRecommendation ? aiRecommendation.recommendedPrice : pricing.ourBid;

          // Determine approval status based on auto-dispatch mode
          // 'full' mode: approved immediately (no approval needed)
          // 'semi' mode: pending_approval (dispatcher must approve before email is sent)
          const approvalStatus = settings.autoMode === 'semi' ? 'pending_approval' : null;

          // Generate context analysis for semi-auto mode (dispatcher approval transparency)
          let contextAnalysisJson: string | null = null;
          if (settings.autoMode === 'semi') {
            try {
              const contextAnalysis = generateDispatchContextAnalysis({
                offer,
                vehicle,
                driver: assignedDriver || null,
                deadheadMiles,
                pricing,
                pricingContext,
              });
              contextAnalysisJson = JSON.stringify(contextAnalysis);
              console.log(`[Auto-Dispatch] ✓ Context analysis generated for semi-auto approval`);
              if (contextAnalysis.flags.hasBlockingIssues) {
                console.log(`[Auto-Dispatch] ⚠️ Blocking issues: ${contextAnalysis.flags.blockingIssues.join(', ')}`);
              }
            } catch (analysisError: any) {
              console.error('[Auto-Dispatch] Context analysis generation failed:', analysisError.message);
            }
          }

          // Create bid for this vehicle with assigned driver and full pricing breakdown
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
            approvalStatus,
            // Mark as auto-generated bid for dispatcher notification routing
            isAutoBid: true,
            // Context analysis for semi-auto approval
            contextAnalysis: contextAnalysisJson,
            // Original price for AI training (before dispatcher corrections)
            originalPrice: finalBidPrice,
            // Unified Pricing Engine v2.0 breakdown fields
            deadheadMiles: deadheadMiles,
            distanceMiles: offer.distanceMiles || 0,
            baseRatePerMile: pricing.breakdown.marketRate,
            weightMultiplier: pricing.breakdown.weightMultiplier,
            vehicleTypeMultiplier: pricing.breakdown.vehicleMultiplier,
            specialPremium: pricing.breakdown.calculatedPrice * (pricing.breakdown.specialMultiplier - 1),
            deadheadCost: pricing.deadheadCost,
            marketRateRange: pricing.breakdown.marketRateRange,
            minimumApplied: pricing.minimumApplied,
            minimumGuarantee: pricing.breakdown.minimumGuarantee,
            confidence: pricing.breakdown.confidence,
            calculationMethod: pricing.breakdown.method,
            weightRange: pricing.breakdown.weightRange,
            specialMultiplier: pricing.breakdown.specialMultiplier,
            appliedSurcharges: JSON.stringify(pricing.breakdown.appliedSurcharges || []),
            aiConfidence: aiRecommendation?.winProbability ? aiRecommendation.winProbability * 100 : null,
            aiWinProbability: aiRecommendation?.winProbability || null,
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

      // Step 7: Send email to broker (only in 'full' mode, skip for 'semi' mode pending approval)
      let emailSent = false;
      const shouldSendEmail = settings.sendEmailImmediately && 
                              settings.autoMode === 'full' && 
                              bidsCreated.length > 0 && 
                              offer.brokerId;
      
      if (shouldSendEmail) {
        try {
          const broker = await this.storage.getBroker(offer.brokerId);
          if (broker && broker.email) {
            const bestBid = bidsCreated[0]; // Use first (best) bid
            
            // Get organization for MC number and contact info
            const organization = organizationId ? await this.storage.getOrganization(organizationId) : null;
            const mcNumber = organization?.mcNumber || carrier.mcNumber || 'N/A';
            const companyName = organization?.name || carrier.companyName || 'Falcon AI TMS';
            const companyPhone = organization?.phones?.[0] || '';
            const companyCity = organization?.city || '';
            const companyState = organization?.state || '';
            const companyLocation = companyCity && companyState ? `${companyCity}, ${companyState}` : '';
            
            // Calculate deadhead for best vehicle
            const bestDeadheadMiles = ProximityAnalyzer.calculateDistance(
              bestVehicle.lat,
              bestVehicle.lng,
              offer.pickupLat || 0,
              offer.pickupLng || 0
            );
            
            // Get vehicle dimensions from size field (stored as "147x55x71" string)
            const vehicleDims = bestVehicle.size || null;
            
            // Calculate ETA (assuming average 50 mph)
            const etaMinutes = Math.round((bestDeadheadMiles / 50) * 60);
            const etaDisplay = etaMinutes >= 60 
              ? `${Math.floor(etaMinutes / 60)}h ${etaMinutes % 60}m`
              : `${etaMinutes}m`;
            
            // Use organization email signature from dispatch settings, with fallback
            const emailSignature = settings.emailSignature || `<p>Best regards,<br>${companyName}</p>`;
            
            // Build email subject and body with professional styled template
            const subject = `Bid $${Math.round(bestBid.price)}: ${offer.pickupCity}, ${offer.pickupState} → ${offer.deliveryCity}, ${offer.deliveryState}`;
            const body = `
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
                  <div style="color: #fff; font-size: 48px; font-weight: 700;">$${Math.round(bestBid.price)}</div>
                  <div style="color: #94a3b8; font-size: 14px; margin-top: 8px;">or your best offer</div>
                </div>
                
                <!-- Load Details Section -->
                <div style="background: #fff; padding: 24px 20px;">
                  ${vehicleDims ? `<div style="margin-bottom: 12px;"><span style="color: #64748b;">Dims:</span> <strong style="color: #1e293b;">${vehicleDims}</strong></div>` : ''}
                  <div style="margin-bottom: 12px;"><span style="color: #64748b;">MC#</span> <strong style="color: #1e293b;">${mcNumber}</strong></div>
                  <div style="margin-bottom: 12px;"><span style="color: #64748b;">Truck is</span> <strong style="color: #1e293b;">${Math.round(bestDeadheadMiles)} miles out</strong></div>
                  <div style="margin-bottom: 0;"><span style="color: #64748b;">ETA is</span> <strong style="color: #1e293b;">${etaDisplay}</strong> <span style="color: #94a3b8; font-size: 12px;">(per Google Maps)</span></div>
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
                
                ${customNotes ? `
                <!-- Additional Notes -->
                <div style="background: #f8fafc; padding: 16px 20px; border-top: 1px solid #e2e8f0;">
                  <div style="color: #64748b; font-size: 12px; text-transform: uppercase; margin-bottom: 8px;">Notes</div>
                  <div style="color: #334155; font-size: 14px;">${customNotes}</div>
                </div>
                ` : ''}
                
                <!-- Email Signature -->
                <div style="padding: 20px; border-top: 1px solid #e2e8f0;">
                  ${emailSignature}
                </div>
                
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
              usePoolRotation: true, // Auto-dispatch uses pool rotation for load balancing
            });
            
            emailSent = emailResult.success;
            if (emailSent) {
              console.log(`[Auto-Dispatch] ✓ Email sent successfully to ${broker.email}`);
              
              // Save sentFromEmail for consistent future replies
              if (emailResult.sentFromEmail) {
                await this.storage.updateBid(bestBid.id, { sentFromEmail: emailResult.sentFromEmail });
                console.log(`[Auto-Dispatch] ✓ Saved sentFromEmail: ${emailResult.sentFromEmail}`);
              }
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
        const reason = settings.autoMode === 'semi'
          ? 'semi-auto mode (pending approval)'
          : !settings.sendEmailImmediately 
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
