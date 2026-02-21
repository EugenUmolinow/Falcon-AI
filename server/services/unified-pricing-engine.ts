/**
 * Unified Pricing Engine v2.1
 * 
 * Экономическая модель:
 * - Рыночные ставки из исторических данных (24,859 бидов)
 * - Минимальные гарантии из брокерской документации
 * - Логика: MAX(market_rate, minimum_guarantee)
 * - Наша диспетчерская маржа: 10-15% (настраиваемая)
 * 
 * v2.1: Extended with unit context (vehicle/driver) for:
 * - Airport PU/DEL premium
 * - Tight fit detection
 * - Non-stackable surcharge
 * - Same-day delivery premium
 * - Solo long-haul penalty
 * - ASAP/Direct premium
 * - Cargo fit validation
 */

import type { Offer, Vehicle, Driver } from "@shared/schema";
import { hasAirportLocation } from "./airport-zipcodes";
import { 
  checkCargoFit, 
  checkCargoWeight, 
  checkSoloDriverFeasibility,
  isSameDay,
  isASAPDirect,
  estimateDriveTimeHours
} from "./vehicle-dimensions";

/**
 * Unit context for pricing calculations
 * Includes vehicle and driver info from the assigned unit
 */
export interface PricingContext {
  vehicle?: {
    size?: string | null;           // "LxWxH" e.g., "630x110x130"
    payloadLbs?: number | null;     // Weight capacity
    isDockHigh?: boolean | null;    // Dock high capability
    speedMph?: number | null;       // Current speed (moving/stationary)
  };
  driver?: {
    driverType?: string | null;     // "solo" | "team"
    driverNotes?: string | null;    // Driver preferences/restrictions
  };
}

/**
 * Pricing calculation result with detailed breakdown
 */
export interface PricingResult {
  // Driver cost (what we pay to driver)
  driverCost: number;
  driverPerMile: number; // Driver cost / distance
  
  // Our bid to broker (driver cost + our margin)
  ourBid: number;
  brokerPerMile: number; // Our bid / distance (what broker pays per mile)
  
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
   * Доплаты/скидки за специальные условия
   */
  private static readonly SPECIAL_MULTIPLIERS = {
    // Surcharges (доплаты) - Cargo characteristics
    fragile: { multiplier: 1.18, label: 'Fragile (+18%)' },
    refrigerated: { multiplier: 1.35, label: 'Refrigerated (+35%)' },
    urgent: { multiplier: 1.45, label: 'Urgent (+45%)' },
    hazmat: { multiplier: 1.28, label: 'Hazmat (+28%)' },
    dockLevel: { multiplier: 1.05, label: 'Dock Level Required (+5%)' },
    
    // Surcharges - Time-based
    earlyPickup: { multiplier: 1.05, label: 'Early Pickup <7am (+5%)' },
    lateDelivery: { multiplier: 1.05, label: 'Late Delivery >8pm (+5%)' },
    narrowWindow: { multiplier: 1.08, label: 'Narrow Time Window (+8%)' },
    
    // Surcharges - Location & Logistics (NEW in v2.1)
    airport: { multiplier: 1.10, label: 'Airport PU/DEL (+10%)' },
    tightFit: { multiplier: 1.05, label: 'Tight Fit ≤2" margin (+5%)' },
    nonStackable: { multiplier: 1.08, label: 'Non-Stackable (+8%)' },
    sameDay: { multiplier: 1.15, label: 'Same-Day Delivery (+15%)' },
    soloLongHaul: { multiplier: 1.10, label: 'Solo Long-Haul >8h (+10%)' },
    asapDirect: { multiplier: 1.12, label: 'ASAP/Direct (+12%)' },
    
    // Discounts (скидки)
    fastLoad: { multiplier: 0.95, label: 'CSA/Fast Load (-5%)' },
    stackable: { multiplier: 0.97, label: 'Stackable (-3%)' },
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
   * @param context - Optional unit context (vehicle/driver) for extended calculations
   * @returns Complete pricing result
   */
  static calculatePrice(
    offer: Offer,
    vehicleType?: string,
    customMarginPercent?: number,
    context?: PricingContext
  ): PricingResult {
    
    const marginPercent = customMarginPercent || this.DEFAULT_MARGIN_PERCENT;
    
    // Extract parameters
    const distanceMiles = offer.distanceMiles || 0;
    const weightLbs = offer.cargoWeight || offer.exactWeightLbs || 0;
    const vehicle = vehicleType || offer.vehicleRequired || 'CARGO_VAN';
    
    // Step 1: Get market rate based on distance
    const { rate: marketRate, range: marketRateRange } = this.getMarketRate(distanceMiles);
    
    // Step 2: Get weight multiplier
    const { multiplier: weightMultiplier, range: weightRange } = this.getWeightMultiplier(weightLbs);
    
    // Step 3: Get vehicle multiplier
    const vehicleMultiplier = this.getVehicleMultiplier(vehicle);
    
    // Step 4: Get special requirements multiplier (with context for v2.1 features)
    const { multiplier: specialMultiplier, surcharges } = this.getSpecialMultiplier(offer, context);
    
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
      driverPerMile: distanceMiles > 0 ? Math.round((driverCost / distanceMiles) * 100) / 100 : 0,
      ourBid: Math.round(ourBid * 100) / 100,
      brokerPerMile: distanceMiles > 0 ? Math.round((ourBid / distanceMiles) * 100) / 100 : 0,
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
   * Applies surcharges and discounts based on offer characteristics
   * v2.1: Extended with context-aware multipliers
   */
  private static getSpecialMultiplier(
    offer: Offer, 
    context?: PricingContext
  ): { multiplier: number; surcharges: string[] } {
    let multiplier = 1.0;
    const surcharges: string[] = [];
    
    // === SURCHARGES - Cargo Characteristics ===
    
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
    
    // Dock Level requirement - limits vehicle options
    if (offer.requiresDockLevel) {
      multiplier *= this.SPECIAL_MULTIPLIERS.dockLevel.multiplier;
      surcharges.push(this.SPECIAL_MULTIPLIERS.dockLevel.label);
    }
    
    // === SURCHARGES - Time-based ===
    const timeAdjustment = this.getTimeBasedMultiplier(offer);
    if (timeAdjustment.multiplier !== 1.0) {
      multiplier *= timeAdjustment.multiplier;
      surcharges.push(...timeAdjustment.labels);
    }
    
    // === SURCHARGES - Location & Logistics (v2.1) ===
    
    // Airport PU/DEL premium
    const airportInfo = hasAirportLocation(offer.pickupZipCode, offer.deliveryZipCode);
    if (airportInfo.hasAirport) {
      multiplier *= this.SPECIAL_MULTIPLIERS.airport.multiplier;
      const airportCode = airportInfo.pickupAirport?.code || airportInfo.deliveryAirport?.code;
      surcharges.push(`Airport ${airportCode} (+10%)`);
    }
    
    // Same-day delivery premium
    if (isSameDay(offer.pickupDate, offer.deliveryDate)) {
      multiplier *= this.SPECIAL_MULTIPLIERS.sameDay.multiplier;
      surcharges.push(this.SPECIAL_MULTIPLIERS.sameDay.label);
    }
    
    // ASAP/Direct premium (check time windows)
    if (isASAPDirect(offer.pickupTime, offer.deliveryTime)) {
      multiplier *= this.SPECIAL_MULTIPLIERS.asapDirect.multiplier;
      surcharges.push(this.SPECIAL_MULTIPLIERS.asapDirect.label);
    }
    
    // Non-stackable cargo premium (only if explicitly marked as NOT stackable)
    if (offer.isStackable === false) {
      multiplier *= this.SPECIAL_MULTIPLIERS.nonStackable.multiplier;
      surcharges.push(this.SPECIAL_MULTIPLIERS.nonStackable.label);
    }
    
    // === CONTEXT-DEPENDENT MULTIPLIERS (require vehicle/driver) ===
    
    if (context?.vehicle) {
      // Tight fit premium (cargo dimensions close to vehicle dimensions)
      const fitResult = checkCargoFit(
        context.vehicle.size,
        offer.dimensionsLengthIn,
        offer.dimensionsWidthIn,
        offer.dimensionsHeightIn
      );
      if (fitResult.tightFit) {
        multiplier *= this.SPECIAL_MULTIPLIERS.tightFit.multiplier;
        surcharges.push(this.SPECIAL_MULTIPLIERS.tightFit.label);
      }
    }
    
    if (context?.driver) {
      // Solo long-haul premium (solo driver with >8h drive)
      const distanceMiles = offer.distanceMiles || 0;
      const soloCheck = checkSoloDriverFeasibility(distanceMiles, context.driver.driverType);
      if (soloCheck.driveTimeHours > 8 && (!context.driver.driverType || context.driver.driverType === 'solo')) {
        multiplier *= this.SPECIAL_MULTIPLIERS.soloLongHaul.multiplier;
        surcharges.push(this.SPECIAL_MULTIPLIERS.soloLongHaul.label);
      }
    }
    
    // === DISCOUNTS (скидки) ===
    
    // CSA/Fast Load - saves driver time
    if (offer.isCsaFastLoad) {
      multiplier *= this.SPECIAL_MULTIPLIERS.fastLoad.multiplier;
      surcharges.push(this.SPECIAL_MULTIPLIERS.fastLoad.label);
    }
    
    // Stackable cargo - more efficient loading (only if explicitly marked as stackable)
    if (offer.isStackable === true) {
      multiplier *= this.SPECIAL_MULTIPLIERS.stackable.multiplier;
      surcharges.push(this.SPECIAL_MULTIPLIERS.stackable.label);
    }
    
    return { multiplier, surcharges };
  }
  
  /**
   * Calculate time-based multipliers from pickup/delivery times
   * Applies surcharges for early pickups, late deliveries, or narrow time windows
   */
  private static getTimeBasedMultiplier(offer: Offer): { multiplier: number; labels: string[] } {
    let multiplier = 1.0;
    const labels: string[] = [];
    
    // Parse pickup time for early morning check (before 7am)
    if (offer.pickupTime) {
      const earlyHour = this.parseTimeHour(offer.pickupTime);
      if (earlyHour !== null && earlyHour < 7) {
        multiplier *= this.SPECIAL_MULTIPLIERS.earlyPickup.multiplier;
        labels.push(this.SPECIAL_MULTIPLIERS.earlyPickup.label);
      }
      
      // Check for narrow time window (less than 2 hours)
      const windowHours = this.parseTimeWindowHours(offer.pickupTime);
      if (windowHours !== null && windowHours <= 2) {
        multiplier *= this.SPECIAL_MULTIPLIERS.narrowWindow.multiplier;
        labels.push(this.SPECIAL_MULTIPLIERS.narrowWindow.label);
      }
    }
    
    // Parse delivery time for late evening check (after 8pm / 20:00)
    if (offer.deliveryTime) {
      const lateHour = this.parseTimeHour(offer.deliveryTime, true); // Get end time
      if (lateHour !== null && lateHour >= 20) {
        multiplier *= this.SPECIAL_MULTIPLIERS.lateDelivery.multiplier;
        labels.push(this.SPECIAL_MULTIPLIERS.lateDelivery.label);
      }
    }
    
    return { multiplier, labels };
  }
  
  /**
   * Parse hour from time string (e.g., "08:00", "9am", "14:00-17:00")
   * @param timeStr - Time string
   * @param getEndTime - If true, get the end time of a range
   */
  private static parseTimeHour(timeStr: string, getEndTime = false): number | null {
    if (!timeStr) return null;
    
    // Handle time range: "08:00-12:00" or "9am-1pm"
    const rangeParts = timeStr.split(/[-–]/);
    const timePart = getEndTime && rangeParts.length > 1 ? rangeParts[1].trim() : rangeParts[0].trim();
    
    // Match 24h format: "08:00", "14:00"
    const match24h = timePart.match(/^(\d{1,2})(?::\d{2})?$/);
    if (match24h) {
      return parseInt(match24h[1], 10);
    }
    
    // Match 12h format: "9am", "5pm", "10:30am"
    const match12h = timePart.match(/^(\d{1,2})(?::\d{2})?\s*(am|pm)$/i);
    if (match12h) {
      let hour = parseInt(match12h[1], 10);
      const isPM = match12h[2].toLowerCase() === 'pm';
      if (isPM && hour !== 12) hour += 12;
      if (!isPM && hour === 12) hour = 0;
      return hour;
    }
    
    return null;
  }
  
  /**
   * Parse time window duration in hours (e.g., "08:00-10:00" = 2 hours)
   */
  private static parseTimeWindowHours(timeStr: string): number | null {
    if (!timeStr) return null;
    
    const rangeParts = timeStr.split(/[-–]/);
    if (rangeParts.length !== 2) return null;
    
    const startHour = this.parseTimeHour(rangeParts[0].trim());
    const endHour = this.parseTimeHour(rangeParts[1].trim());
    
    if (startHour === null || endHour === null) return null;
    
    return endHour - startHour;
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
    customMarginPercent?: number,
    context?: PricingContext
  ): PricingResult & { deadheadCost: number; deliveryCost: number } {
    
    const marginPercent = customMarginPercent || this.DEFAULT_MARGIN_PERCENT;
    
    // Build context from vehicle if not provided
    const effectiveContext: PricingContext = context || {
      vehicle: {
        size: vehicle.size,
        payloadLbs: vehicle.payloadLbs,
        isDockHigh: vehicle.isDockHigh,
        speedMph: vehicle.speedMph,
      },
    };
    
    // Calculate delivery cost (loaded miles) with context for v2.1 features
    const deliveryResult = this.calculatePrice(offer, vehicle.vehicleType, 0, effectiveContext); // 0% margin for intermediate calculation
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
    
    const distanceMiles = offer.distanceMiles || 0;
    const totalMiles = distanceMiles + (deadheadMiles || 0);
    const effectiveRate = totalMiles > 0 ? totalDriverCost / totalMiles : 0;
    
    return {
      ...deliveryResult,
      driverCost: Math.round(totalDriverCost * 100) / 100,
      driverPerMile: totalMiles > 0 ? Math.round((totalDriverCost / totalMiles) * 100) / 100 : 0,
      ourBid: Math.round(ourBid * 100) / 100,
      brokerPerMile: totalMiles > 0 ? Math.round((ourBid / totalMiles) * 100) / 100 : 0,
      ourMargin: Math.round(ourMargin * 100) / 100,
      ourMarginPercent: Math.round(marginPercent * 10) / 10,
      effectiveRatePerMile: Math.round(effectiveRate * 100) / 100,
      deadheadCost: Math.round(deadheadCost * 100) / 100,
      deliveryCost: Math.round(deliveryCost * 100) / 100,
    };
  }
}
