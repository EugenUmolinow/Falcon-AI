/**
 * Carrier Pricing Service
 * Integration with external Carrier Pricing Engine API
 * Calculates recommended driver prices based on distance, vehicle type, and cargo requirements
 */

import axios from 'axios';
import type { Offer } from '@shared/schema';

// Configure the Carrier Pricing API endpoint
const PRICING_API_URL = process.env.CARRIER_PRICING_API_URL || 'https://your-pricing-repl.replit.app';

interface CarrierPricingRequest {
  distance_miles: number;
  vehicle_type: 'CARGO_VAN' | 'BOX_TRUCK' | 'SMALL_STRAIGHT' | 'LARGE_STRAIGHT' | 'TRACTOR_TRAILER';
  weight_lbs: number;
  requires_refrigeration?: boolean;
  is_urgent?: boolean;
  is_fragile?: boolean;
  is_hazmat?: boolean;
}

interface CarrierPricingResponse {
  success: boolean;
  price: number;
  base_price: number;
  distance_miles: number;
  price_per_mile: number;
  vehicle_type: string;
  minimum_payment: number;
  breakdown: {
    base_price: number;
    [key: string]: any;
  };
}

/**
 * Map internal vehicle type to Carrier Pricing API format
 */
function mapVehicleType(vehicleRequired?: string | null): CarrierPricingRequest['vehicle_type'] {
  if (!vehicleRequired) return 'CARGO_VAN';
  
  const normalized = vehicleRequired.toUpperCase().replace(/\s+/g, '_');
  
  // Map common variations
  const mapping: Record<string, CarrierPricingRequest['vehicle_type']> = {
    'CARGO_VAN': 'CARGO_VAN',
    'VAN': 'CARGO_VAN',
    'SPRINTER': 'CARGO_VAN',
    'BOX_TRUCK': 'BOX_TRUCK',
    'BOX': 'BOX_TRUCK',
    'SMALL_STRAIGHT': 'SMALL_STRAIGHT',
    'STRAIGHT': 'SMALL_STRAIGHT',
    'LARGE_STRAIGHT': 'LARGE_STRAIGHT',
    'TRACTOR': 'TRACTOR_TRAILER',
    'TRACTOR_TRAILER': 'TRACTOR_TRAILER',
    'SEMI': 'TRACTOR_TRAILER',
  };
  
  return mapping[normalized] || 'CARGO_VAN';
}

/**
 * Calculate Haversine distance between two points
 */
function calculateDistance(
  lat1: number, 
  lon1: number, 
  lat2: number, 
  lon2: number
): number {
  const R = 3959; // Earth's radius in miles
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

/**
 * Get coordinates for a city/state combination (simplified geocoding)
 * In production, use Google Maps Geocoding API
 */
async function getCoordinates(city: string, state: string): Promise<{ lat: number; lng: number } | null> {
  // Simplified mock coordinates for major US cities
  // In production, integrate with Google Maps Geocoding API
  const mockCoordinates: Record<string, { lat: number; lng: number }> = {
    'PONCE DE LEON,FL': { lat: 30.7218, lng: -85.9355 },
    'MIAMI,FL': { lat: 25.7617, lng: -80.1918 },
    'CHARLOTTE,NC': { lat: 35.2271, lng: -80.8431 },
    'CHARLESTON,SC': { lat: 32.7765, lng: -79.9311 },
    'CHICAGO,IL': { lat: 41.8781, lng: -87.6298 },
    'DALLAS,TX': { lat: 32.7767, lng: -96.7970 },
    'HOUSTON,TX': { lat: 29.7604, lng: -95.3698 },
    'DENVER,CO': { lat: 39.7392, lng: -104.9903 },
  };
  
  const key = `${city.toUpperCase()},${state.toUpperCase()}`;
  return mockCoordinates[key] || null;
}

/**
 * Calculate route distance from offer pickup to delivery
 */
async function calculateOfferDistance(offer: Offer): Promise<number> {
  // Priority 1: Use pre-calculated distance from email (most accurate)
  if (offer.distanceMiles && offer.distanceMiles > 0) {
    return offer.distanceMiles;
  }
  
  // Priority 2: Calculate from GPS coordinates
  if (offer.pickupLat && offer.pickupLng && offer.deliveryLat && offer.deliveryLng) {
    return calculateDistance(
      offer.pickupLat,
      offer.pickupLng,
      offer.deliveryLat,
      offer.deliveryLng
    );
  }
  
  // Priority 3: Try to calculate from city/state
  if (offer.pickupCity && offer.pickupState && offer.deliveryCity && offer.deliveryState) {
    const pickupCoords = await getCoordinates(offer.pickupCity, offer.pickupState);
    const deliveryCoords = await getCoordinates(offer.deliveryCity, offer.deliveryState);
    
    if (pickupCoords && deliveryCoords) {
      return calculateDistance(
        pickupCoords.lat,
        pickupCoords.lng,
        deliveryCoords.lat,
        deliveryCoords.lng
      );
    }
  }
  
  // Fallback: estimate 300 miles as average (should rarely be used now)
  console.warn(`[Carrier Pricing] No distance available for offer, using 300mi fallback`);
  return 300;
}

/**
 * Get weight multiplier based on cargo weight
 * Per Carrier Pricing Engine documentation
 */
function getWeightMultiplier(weightLbs: number): number {
  if (weightLbs <= 2000) return 1.0;
  if (weightLbs <= 4000) return 1.08; // +8%
  if (weightLbs <= 8000) return 1.20; // +20%
  if (weightLbs <= 15000) return 1.35; // +35%
  if (weightLbs <= 25000) return 1.55; // +55%
  return 1.80; // +80% for >25,000 lbs
}

/**
 * Calculate local pricing using built-in pricing engine
 * Based on Carrier Pricing Engine documentation
 * Includes: base rates, weight multipliers, distance discounts, service modifiers, minimum payment
 */
function calculateLocalPricing(
  distance: number,
  vehicleType: CarrierPricingRequest['vehicle_type'],
  offer: Offer
): { price: number; pricePerMile: number; breakdown: any } {
  // Base rates per mile by vehicle type (from Carrier Pricing Engine documentation)
  const baseRates: Record<CarrierPricingRequest['vehicle_type'], number> = {
    'CARGO_VAN': 1.20,
    'BOX_TRUCK': 1.20,
    'SMALL_STRAIGHT': 1.40,
    'LARGE_STRAIGHT': 1.70,
    'TRACTOR_TRAILER': 2.10,
  };

  // Minimum guaranteed payment by vehicle type
  const minimumPayment: Record<CarrierPricingRequest['vehicle_type'], number> = {
    'CARGO_VAN': 500,
    'BOX_TRUCK': 700,
    'SMALL_STRAIGHT': 700,
    'LARGE_STRAIGHT': 900,
    'TRACTOR_TRAILER': 950,
  };

  const baseRatePerMile = baseRates[vehicleType] || 1.20;
  const minPayment = minimumPayment[vehicleType] || 500;
  
  // Apply weight multiplier
  const weight = offer.cargoWeight || 3500; // Default 3500 lbs
  const weightMultiplier = getWeightMultiplier(weight);
  let adjustedRate = baseRatePerMile * weightMultiplier;

  // Apply distance discount for long routes
  let distanceMultiplier = 1.0;
  if (distance > 1000) {
    distanceMultiplier = 0.92; // -8% for >1000 miles
  } else if (distance > 500) {
    distanceMultiplier = 0.96; // -4% for >500 miles
  }
  adjustedRate *= distanceMultiplier;

  // Calculate base price
  let basePrice = distance * adjustedRate;

  // Apply minimum payment guarantee
  if (basePrice < minPayment) {
    basePrice = minPayment;
  }

  const breakdown: any = {
    base_price: Math.round(basePrice * 100) / 100,
    distance_miles: distance,
    base_rate_per_mile: baseRatePerMile,
    weight_lbs: weight,
    weight_multiplier: weightMultiplier,
    distance_multiplier: distanceMultiplier,
    minimum_payment: minPayment,
    modifiers: {}
  };

  // Apply service modifiers
  let finalPrice = basePrice;
  
  if (offer.isRefrigerated) {
    finalPrice *= 1.35; // +35%
    breakdown.modifiers.refrigeration = '+35%';
  }
  if (offer.isUrgent) {
    finalPrice *= 1.45; // +45%
    breakdown.modifiers.urgent = '+45%';
  }
  if (offer.isFragile) {
    finalPrice *= 1.18; // +18%
    breakdown.modifiers.fragile = '+18%';
  }
  if (offer.isHazmat) {
    finalPrice *= 1.28; // +28%
    breakdown.modifiers.hazmat = '+28%';
  }

  finalPrice = Math.round(finalPrice * 100) / 100;
  const pricePerMile = Math.round((finalPrice / distance) * 100) / 100;

  return {
    price: finalPrice,
    pricePerMile,
    breakdown
  };
}

/**
 * Get recommended driver price from Carrier Pricing Engine
 * Uses local pricing calculation as primary method
 */
export async function getRecommendedDriverPrice(offer: Offer): Promise<{
  price: number;
  pricePerMile: number;
  distance: number;
  breakdown: any;
} | null> {
  try {
    const distance = await calculateOfferDistance(offer);
    const vehicleType = mapVehicleType(offer.vehicleRequired);
    
    console.log(`[Carrier Pricing] Calculating price: ${distance}mi, vehicle: ${vehicleType}`);
    
    // Use local pricing engine
    const pricing = calculateLocalPricing(distance, vehicleType, offer);
    
    console.log(`[Carrier Pricing] Recommended price: $${pricing.price} (${pricing.pricePerMile}/mi)`);
    
    return {
      price: pricing.price,
      pricePerMile: pricing.pricePerMile,
      distance,
      breakdown: pricing.breakdown,
    };
  } catch (error) {
    console.error('[Carrier Pricing] Error getting recommendation:', error);
    // Return null to allow manual price entry
    return null;
  }
}

/**
 * Calculate price estimate from parsed email data (before offer is created)
 * Uses Carrier Pricing Engine logic for realistic market pricing
 */
export function calculatePriceFromEmailData(
  distance: number,
  vehicleType?: string | null,
  weight?: number,
  isRefrigerated?: boolean,
  isUrgent?: boolean,
  isFragile?: boolean,
  isHazmat?: boolean
): number {
  const mappedVehicleType = mapVehicleType(vehicleType);
  
  // Create minimal offer-like object for pricing
  const mockOffer = {
    cargoWeight: weight || 3500,
    isRefrigerated: isRefrigerated || false,
    isUrgent: isUrgent || false,
    isFragile: isFragile || false,
    isHazmat: isHazmat || false,
  } as Offer;
  
  const pricing = calculateLocalPricing(distance, mappedVehicleType, mockOffer);
  return pricing.price;
}

/**
 * Calculate margin between broker and driver prices
 */
export function calculateMargin(brokerPrice: number, driverPrice: number): {
  margin: number;
  marginPercent: number;
} {
  const margin = brokerPrice - driverPrice;
  const marginPercent = brokerPrice > 0 ? (margin / brokerPrice) * 100 : 0;
  
  return {
    margin: Math.round(margin * 100) / 100,
    marginPercent: Math.round(marginPercent * 100) / 100,
  };
}
