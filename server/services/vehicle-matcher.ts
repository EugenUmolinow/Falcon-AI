import type { Vehicle, Offer } from "@shared/schema";
import { ProximityAnalyzer, type VehicleWithDistance } from "./proximity-analyzer";

/**
 * Vehicle type matching logic
 * Maps our vehicle types to compatible offer requirements
 * Key = our vehicle type (lowercase with underscore)
 * Value = list of offer requirements this vehicle can handle
 */
const VEHICLE_TYPE_MAPPING: Record<string, string[]> = {
  // Cargo Van can handle: Cargo Van, Sprinter, Sprinter Van loads
  "cargo_van": ["CARGO VAN", "CARGO", "SPRINTER", "SPRINTER VAN", "VAN", "CARGOEXP"],
  
  // Small Straight can handle: Small Straight, Cargo Van, Sprinter loads
  "small_straight": ["SMALL STRAIGHT", "CARGO VAN", "CARGO", "SPRINTER", "SPRINTER VAN", "VAN", "BOX TRUCK"],
  
  // Large Straight can handle: Large Straight, Small Straight loads
  "large_straight": ["LARGE STRAIGHT", "SMALL STRAIGHT", "STRAIGHT", "BOX TRUCK", "26FT"],
  
  // Tractor Trailer can handle: Tractor, Large Straight, Semi, Flatbed loads
  "tractor_trailer": ["TRACTOR", "LARGE STRAIGHT", "SEMI", "FLATBED", "53FT", "TRAILER"],
  
  // Refrigerated trucks
  "refrigerated": ["REEFER", "REFRIGERATED", "TEMP CONTROLLED"],
  
  // Flatbed
  "flatbed": ["FLATBED", "OPEN DECK"],
};

export interface VehicleMatchResult extends VehicleWithDistance {
  matchScore: number; // 0-100, higher is better
  matchReasons: string[]; // Why this vehicle was selected
}

export interface VehicleMatchCriteria {
  maxDistanceMiles: number; // Default: 200
  requireExactTypeMatch: boolean; // Default: false (allow compatible types)
  excludeOutOfService: boolean; // Default: true
  preferAvailable: boolean; // Default: true (prioritize Available over In Service)
}

/**
 * Vehicle Matcher Service
 * Automatically selects optimal vehicles based on multiple criteria:
 * - Proximity to pickup location
 * - Availability status
 * - Vehicle type compatibility
 * - Special cargo requirements
 */
export class VehicleMatcher {
  /**
   * Match vehicles to an offer based on multiple criteria
   * @param offer - The freight offer
   * @param allVehicles - All vehicles in fleet
   * @param criteria - Matching criteria
   * @returns Matched vehicles sorted by score (best matches first)
   */
  static matchVehicles(
    offer: Offer,
    allVehicles: Vehicle[],
    criteria: Partial<VehicleMatchCriteria> = {}
  ): VehicleMatchResult[] {
    // Apply defaults
    const {
      maxDistanceMiles = 200,
      requireExactTypeMatch = false,
      excludeOutOfService = true,
      preferAvailable = true,
    } = criteria;

    console.log(`[Vehicle Matcher] Matching vehicles for offer #${offer.id}`);
    console.log(`[Vehicle Matcher] Criteria: ${maxDistanceMiles}mi, excludeOutOfService=${excludeOutOfService}`);

    // Step 1: Filter by availability status
    let filteredVehicles = allVehicles;
    if (excludeOutOfService) {
      filteredVehicles = filteredVehicles.filter(
        v => v.status !== "out_of_service"
      );
      console.log(
        `[Vehicle Matcher] After status filter: ${filteredVehicles.length}/${allVehicles.length} vehicles`
      );
    }

    // Step 2: Calculate proximity and filter by distance
    const vehiclesWithDistance = ProximityAnalyzer.analyzeProximity(
      offer,
      filteredVehicles,
      maxDistanceMiles
    );

    if (vehiclesWithDistance.length === 0) {
      console.log(`[Vehicle Matcher] No vehicles within ${maxDistanceMiles} miles`);
      return [];
    }

    // Step 3: Filter by vehicle type compatibility
    const typeFilteredVehicles = this.filterByVehicleType(
      offer,
      vehiclesWithDistance,
      requireExactTypeMatch
    );

    console.log(
      `[Vehicle Matcher] After type filter: ${typeFilteredVehicles.length}/${vehiclesWithDistance.length} vehicles`
    );

    // Step 4: Calculate match scores
    const matchedVehicles = typeFilteredVehicles.map(vehicle =>
      this.calculateMatchScore(offer, vehicle, preferAvailable)
    );

    // Step 5: Sort by match score (highest first)
    const sorted = matchedVehicles.sort((a, b) => b.matchScore - a.matchScore);

    console.log(
      `[Vehicle Matcher] Final matches: ${sorted.length} vehicles (top score: ${sorted[0]?.matchScore || 0})`
    );

    return sorted;
  }

  /**
   * Filter vehicles by type compatibility with cargo requirements
   */
  private static filterByVehicleType(
    offer: Offer,
    vehicles: VehicleWithDistance[],
    requireExact: boolean
  ): VehicleWithDistance[] {
    const requiredType = offer.vehicleRequired?.toUpperCase()?.trim() || offer.loadType?.toUpperCase()?.trim();
    
    if (!requiredType) {
      // No specific type requirement, return all vehicles
      return vehicles;
    }

    console.log(`[Vehicle Matcher] Required type from offer: "${requiredType}"`);

    if (requireExact) {
      // Exact match only
      return vehicles.filter(v =>
        v.vehicleType.toUpperCase().includes(requiredType) ||
        requiredType.includes(v.vehicleType.toUpperCase())
      );
    }

    // Compatible type matching using VEHICLE_TYPE_MAPPING
    return vehicles.filter(vehicle => {
      // Normalize vehicle type: "cargo_van" or "CARGO VAN" -> "cargo_van"
      const vehicleTypeNormalized = vehicle.vehicleType.toLowerCase().replace(/\s+/g, '_');
      
      // Direct lookup in mapping
      const compatibleLoads = VEHICLE_TYPE_MAPPING[vehicleTypeNormalized];
      
      if (compatibleLoads) {
        // Check if required type matches any compatible load
        const isCompatible = compatibleLoads.some(load => {
          // Check exact match or if required type contains the load type
          return requiredType === load || 
                 requiredType.includes(load) || 
                 load.includes(requiredType);
        });
        
        if (isCompatible) {
          console.log(`[Vehicle Matcher] ✓ Vehicle ${vehicle.id} (${vehicle.vehicleType}) compatible with "${requiredType}"`);
        }
        
        return isCompatible;
      }
      
      // Fallback for types not in mapping: partial string match
      const vehicleTypeUpper = vehicle.vehicleType.toUpperCase().replace(/_/g, ' ');
      const fallbackMatch = vehicleTypeUpper.includes(requiredType) || requiredType.includes(vehicleTypeUpper);
      
      if (fallbackMatch) {
        console.log(`[Vehicle Matcher] ✓ Vehicle ${vehicle.id} (${vehicle.vehicleType}) fallback match with "${requiredType}"`);
      }
      
      return fallbackMatch;
    });
  }

  /**
   * Calculate match score for a vehicle (0-100)
   * Higher score = better match
   */
  private static calculateMatchScore(
    offer: Offer,
    vehicle: VehicleWithDistance,
    preferAvailable: boolean
  ): VehicleMatchResult {
    let score = 0;
    const reasons: string[] = [];

    // Distance score (max 50 points)
    // Closer vehicles score higher
    const maxDistance = 200;
    const distanceScore = Math.max(0, 50 - (vehicle.distanceToPickup / maxDistance) * 50);
    score += distanceScore;
    reasons.push(`${vehicle.distanceToPickup}mi away`);

    // Availability score (max 30 points)
    if (vehicle.status === "available") {
      score += 30;
      reasons.push("Available now");
    } else if (vehicle.status === "in_service" && preferAvailable) {
      score += 15;
      reasons.push("Currently in service");
    } else if (vehicle.status === "busy") {
      score += 5;
      reasons.push("Busy");
    }

    // Type match score (max 20 points)
    const requiredType = offer.vehicleRequired?.toUpperCase() || offer.loadType?.toUpperCase();
    if (requiredType) {
      const vehicleType = vehicle.vehicleType.toUpperCase();
      if (vehicleType.includes(requiredType) || requiredType.includes(vehicleType)) {
        score += 20;
        reasons.push("Exact type match");
      } else {
        score += 10;
        reasons.push("Compatible type");
      }
    }

    // Special requirements bonus/penalty
    if (offer.isRefrigerated && vehicle.vehicleType.toLowerCase().includes("refrigerated")) {
      score += 10;
      reasons.push("Refrigerated capability");
    }

    // Capacity check (if available)
    if (offer.cargoWeight && vehicle.payloadLbs) {
      if (offer.cargoWeight <= vehicle.payloadLbs) {
        score += 5;
        reasons.push("Sufficient capacity");
      } else {
        score -= 20;
        reasons.push("⚠️ Weight exceeds capacity");
      }
    }

    return {
      ...vehicle,
      matchScore: Math.round(score),
      matchReasons: reasons,
    };
  }

  /**
   * Get the best matching vehicle for an offer
   * @param offer - The freight offer
   * @param allVehicles - All vehicles in fleet
   * @param criteria - Matching criteria
   * @returns Best matched vehicle or null if none found
   */
  static findBestMatch(
    offer: Offer,
    allVehicles: Vehicle[],
    criteria: Partial<VehicleMatchCriteria> = {}
  ): VehicleMatchResult | null {
    const matches = this.matchVehicles(offer, allVehicles, criteria);
    return matches[0] || null;
  }
}
