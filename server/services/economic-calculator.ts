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
