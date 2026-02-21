/**
 * Dispatch Context Analyzer
 * Generates comprehensive context analysis for semi-auto dispatch approval
 * Provides transparent reasoning for dispatcher decision making
 */

import type { Offer, Vehicle, Driver, DispatchContextAnalysis } from "@shared/schema";
import { 
  checkCargoFit, 
  checkCargoWeight, 
  checkSoloDriverFeasibility,
  checkTimingFeasibility,
  isSameDay,
  isASAPDirect,
  estimateDriveTimeHours,
} from "./vehicle-dimensions";
import { hasAirportLocation } from "./airport-zipcodes";
import { PricingContext } from "./unified-pricing-engine";

interface AnalysisParams {
  offer: Offer;
  vehicle: Vehicle;
  driver: Driver | null;
  deadheadMiles: number;
  pricing: any; // PricingResult
  pricingContext?: PricingContext;
}

/**
 * Parse load notes into structured breakdown
 */
function parseLoadNotes(notes: string | null): string[] {
  if (!notes) return [];
  
  const breakdown: string[] = [];
  const lowerNotes = notes.toLowerCase();
  
  // Check for common keywords
  if (lowerNotes.includes('fragile') || lowerNotes.includes('handle with care')) {
    breakdown.push('⚠️ Fragile cargo - requires careful handling');
  }
  if (lowerNotes.includes('refrigerat') || lowerNotes.includes('temp control') || lowerNotes.includes('reefer')) {
    breakdown.push('❄️ Temperature controlled - verify reefer unit');
  }
  if (lowerNotes.includes('hazmat') || lowerNotes.includes('hazardous')) {
    breakdown.push('☢️ Hazmat - requires certification');
  }
  if (lowerNotes.includes('dock') || lowerNotes.includes('lift gate') || lowerNotes.includes('liftgate')) {
    breakdown.push('🚛 Dock or liftgate required');
  }
  if (lowerNotes.includes('appointment') || lowerNotes.includes('appt')) {
    breakdown.push('📅 Appointment required - confirm timing');
  }
  if (lowerNotes.includes('team') || lowerNotes.includes('2 driver')) {
    breakdown.push('👥 Team drivers preferred');
  }
  if (lowerNotes.includes('asap') || lowerNotes.includes('urgent') || lowerNotes.includes('hot')) {
    breakdown.push('🔥 Urgent/ASAP load - expedited handling');
  }
  if (lowerNotes.includes('stackable')) {
    breakdown.push('📦 Stackable cargo');
  }
  if (lowerNotes.includes('non-stackable') || lowerNotes.includes('not stackable') || lowerNotes.includes('no stack')) {
    breakdown.push('🚫 Non-stackable - single layer only');
  }
  if (lowerNotes.includes('pallet') || lowerNotes.includes('palletized')) {
    breakdown.push('📦 Palletized cargo');
  }
  if (lowerNotes.includes('oversized') || lowerNotes.includes('oversize')) {
    breakdown.push('📐 Oversized cargo - verify fit');
  }
  
  // If no keywords found, just show the notes
  if (breakdown.length === 0 && notes.trim()) {
    breakdown.push(`📝 ${notes.substring(0, 100)}${notes.length > 100 ? '...' : ''}`);
  }
  
  return breakdown;
}

/**
 * Determine driver-load compatibility based on notes
 */
function analyzeDriverLoadMatch(driverNotes: string | null, loadNotes: string | null): string | null {
  if (!driverNotes && !loadNotes) return null;
  
  const driverLower = (driverNotes || '').toLowerCase();
  const loadLower = (loadNotes || '').toLowerCase();
  
  const matches: string[] = [];
  const conflicts: string[] = [];
  
  // Check hazmat
  if (loadLower.includes('hazmat') || loadLower.includes('hazardous')) {
    if (driverLower.includes('hazmat') || driverLower.includes('cdl')) {
      matches.push('Driver has hazmat certification');
    } else {
      conflicts.push('Load requires hazmat, driver certification unknown');
    }
  }
  
  // Check team preference
  if (loadLower.includes('team')) {
    if (driverLower.includes('team')) {
      matches.push('Driver is team, load prefers team');
    }
  }
  
  // Check long haul experience
  if (loadLower.includes('long haul') || loadLower.includes('cross country')) {
    if (driverLower.includes('long haul') || driverLower.includes('otr')) {
      matches.push('Driver experienced in long haul');
    }
  }
  
  if (matches.length > 0) {
    return `✅ ${matches.join(', ')}`;
  }
  if (conflicts.length > 0) {
    return `⚠️ ${conflicts.join(', ')}`;
  }
  
  return null;
}

/**
 * Check if vehicle type matches offer requirements
 */
function checkVehicleTypeMatch(vehicle: Vehicle, offer: Offer): { match: boolean; priceImpact: string | null } {
  const vehicleType = vehicle.vehicleType?.toLowerCase() || '';
  const required = (offer.vehicleRequired || offer.equipmentType || '').toLowerCase();
  
  if (!required) {
    return { match: true, priceImpact: null };
  }
  
  // Direct match
  if (vehicleType.includes(required) || required.includes(vehicleType)) {
    return { match: true, priceImpact: null };
  }
  
  // Van can do cargo van
  if (required.includes('cargo van') && vehicleType.includes('van')) {
    return { match: true, priceImpact: null };
  }
  
  // Straight truck can do small straight
  if (required.includes('straight') && vehicleType.includes('straight')) {
    return { match: true, priceImpact: null };
  }
  
  // Upgrade scenarios (acceptable but may affect price)
  if (required.includes('cargo van') && vehicleType.includes('straight')) {
    return { match: true, priceImpact: '📈 Upgrade: using straight truck for van load' };
  }
  if (required.includes('small straight') && vehicleType.includes('large straight')) {
    return { match: true, priceImpact: '📈 Upgrade: using large straight for small straight load' };
  }
  
  // Mismatch
  return { match: false, priceImpact: `❌ Type mismatch: need ${required}, have ${vehicleType}` };
}

/**
 * Determine if today or tomorrow
 */
function getTodayTomorrowStatus(pickupDate: Date | string | null): 'today' | 'tomorrow' | 'future' | null {
  if (!pickupDate) return null;
  
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  
  const pickup = new Date(pickupDate);
  pickup.setHours(0, 0, 0, 0);
  
  if (pickup.getTime() === today.getTime()) return 'today';
  if (pickup.getTime() === tomorrow.getTime()) return 'tomorrow';
  return 'future';
}

/**
 * Check if vehicle is moving based on recent GPS updates
 */
function isVehicleMoving(vehicle: Vehicle): boolean {
  if (!vehicle.lastLocationUpdate) return false;
  
  const lastUpdate = new Date(vehicle.lastLocationUpdate);
  const now = new Date();
  const hoursSinceUpdate = (now.getTime() - lastUpdate.getTime()) / (1000 * 60 * 60);
  
  // Consider moving if updated within last 30 minutes and has speed
  if (hoursSinceUpdate < 0.5 && vehicle.speed && vehicle.speed > 5) {
    return true;
  }
  
  return false;
}

/**
 * Format hour number to readable time
 */
function formatHour(hour: number | null | undefined): string | null {
  if (hour === null || hour === undefined) return null;
  const h = Math.floor(hour);
  const m = Math.round((hour - h) * 60);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const displayHour = h > 12 ? h - 12 : h === 0 ? 12 : h;
  return `${displayHour}:${m.toString().padStart(2, '0')} ${ampm}`;
}

/**
 * Generate complete dispatch context analysis
 */
export function generateDispatchContextAnalysis(params: AnalysisParams): DispatchContextAnalysis {
  const { offer, vehicle, driver, deadheadMiles, pricing } = params;
  
  const warnings: string[] = [];
  const blockingIssues: string[] = [];
  
  // === Driver Selection Analysis ===
  const vehicleTypeCheck = checkVehicleTypeMatch(vehicle, offer);
  if (!vehicleTypeCheck.match) {
    blockingIssues.push(vehicleTypeCheck.priceImpact || 'Vehicle type mismatch');
  }
  
  const driverNotesMatch = analyzeDriverLoadMatch(driver?.driverNotes || null, offer.loadNotes || null);
  
  const driverSelection = {
    vehicleId: vehicle.id,
    vehicleNumber: vehicle.vehicleNumber || vehicle.vin || `V-${vehicle.id}`,
    vehicleType: vehicle.vehicleType || 'unknown',
    driverId: driver?.id || null,
    driverName: driver ? `${driver.firstName} ${driver.lastName}` : 'Unassigned',
    driverType: (driver?.driverType as 'solo' | 'team' | null) || null,
    driverNotes: driver?.driverNotes || null,
    
    currentLocation: vehicle.location || `${vehicle.lat?.toFixed(4) || 0}, ${vehicle.lng?.toFixed(4) || 0}`,
    deadheadMiles: Math.round(deadheadMiles * 10) / 10,
    isMoving: isVehicleMoving(vehicle),
    lastGpsUpdate: vehicle.lastLocationUpdate?.toISOString() || null,
    
    vehicleTypeMatch: vehicleTypeCheck.match,
    vehicleTypePriceImpact: vehicleTypeCheck.priceImpact,
    
    driverNotesMatch,
  };
  
  // === Load Suitability Analysis ===
  const fitResult = checkCargoFit(
    vehicle.size,
    offer.dimensionsLengthIn,
    offer.dimensionsWidthIn,
    offer.dimensionsHeightIn
  );
  
  const weightResult = checkCargoWeight(vehicle.payloadLbs, offer.cargoWeight);
  
  // Check if would fit with 2 inch less (borderline cases)
  const wouldFitWith2InchLess = offer.dimensionsLengthIn && offer.dimensionsWidthIn && offer.dimensionsHeightIn
    ? checkCargoFit(
        vehicle.size,
        (offer.dimensionsLengthIn || 0) + 2,
        (offer.dimensionsWidthIn || 0) + 2,
        (offer.dimensionsHeightIn || 0) + 2
      ).fits
    : null;
  
  // Check stacking scenario
  const wouldFitWithStackingDisabled = fitResult.tightFit && offer.dimensionsHeightIn
    ? checkCargoFit(
        vehicle.size,
        offer.dimensionsLengthIn,
        offer.dimensionsWidthIn,
        (offer.dimensionsHeightIn || 0) * 2 // Double height for non-stacked
      ).fits
    : null;
  
  if (!fitResult.fits) {
    blockingIssues.push(...fitResult.issues);
  } else if (fitResult.tightFit) {
    warnings.push('Tight cargo fit - verify dimensions before dispatch');
  }
  
  if (!weightResult.fits && weightResult.issue) {
    blockingIssues.push(weightResult.issue);
  } else if (weightResult.utilization && weightResult.utilization > 90) {
    warnings.push(`Heavy load: ${weightResult.utilization.toFixed(0)}% of vehicle capacity`);
  }
  
  const loadSuitability = {
    cargoFits: fitResult.fits,
    cargoFitMargins: fitResult.margins,
    cargoFitIssues: fitResult.issues,
    tightFit: fitResult.tightFit,
    wouldFitWithStackingDisabled,
    wouldFitWith2InchLess,
    
    weightFits: weightResult.fits,
    weightUtilization: weightResult.utilization,
    weightMargin: weightResult.margin,
    weightIssue: weightResult.issue || null,
    
    loadNotesBreakdown: parseLoadNotes(offer.loadNotes),
  };
  
  // === Timing Verification Analysis ===
  const distanceMiles = offer.distanceMiles || 0;
  const driveTimeHours = estimateDriveTimeHours(distanceMiles);
  
  const soloCheck = checkSoloDriverFeasibility(distanceMiles, driver?.driverType);
  const timingCheck = checkTimingFeasibility(
    distanceMiles,
    offer.pickupTime,
    offer.deliveryTime,
    1 // 1 hour buffer
  );
  
  const pickupIsAirport = hasAirportLocation(offer.pickupZipCode);
  const deliveryIsAirport = hasAirportLocation(offer.deliveryZipCode);
  
  const sameDayCheck = isSameDay(offer.pickupDate, offer.deliveryDate);
  const asapCheck = isASAPDirect(offer.pickupTime, offer.deliveryTime);
  
  if (!soloCheck.feasible && soloCheck.issue) {
    blockingIssues.push(soloCheck.issue);
  } else if (soloCheck.issue) {
    warnings.push(soloCheck.issue);
  }
  
  if (!timingCheck.feasible && timingCheck.issue) {
    blockingIssues.push(timingCheck.issue);
  } else if (timingCheck.issue) {
    warnings.push(timingCheck.issue);
  }
  
  const timing = {
    pickupDate: offer.pickupDate?.toISOString().split('T')[0] || null,
    deliveryDate: offer.deliveryDate?.toISOString().split('T')[0] || null,
    pickupTime: offer.pickupTime || null,
    deliveryTime: offer.deliveryTime || null,
    isSameDay: sameDayCheck,
    isTodayOrTomorrow: getTodayTomorrowStatus(offer.pickupDate),
    
    isAsapDirect: asapCheck,
    timeWindowHours: null, // Could parse from time window
    
    driveTimeHours: Math.round(driveTimeHours * 10) / 10,
    soloDriverCanComplete: soloCheck.feasible,
    soloDriverIssue: soloCheck.issue || null,
    
    canMakeDeliveryWith1HourBuffer: timingCheck.feasible,
    arrivalTimeEstimate: formatHour(timingCheck.arrivalTime),
    deliveryDeadline: formatHour(timingCheck.deadline),
    bufferTimingIssue: timingCheck.issue || null,
    
    pickupIsAirport,
    deliveryIsAirport,
    airportPremiumApplied: pickupIsAirport || deliveryIsAirport,
  };
  
  // === Pricing Breakdown Analysis ===
  const breakdown = pricing.breakdown || {};
  const appliedSurcharges = breakdown.appliedSurcharges || [];
  
  const pricingAnalysis = {
    baseRatePerMile: breakdown.marketRate || 0,
    distanceMiles: offer.distanceMiles || 0,
    deadheadMiles: Math.round(deadheadMiles * 10) / 10,
    deadheadCost: pricing.deadheadCost || 0,
    
    weightMultiplier: breakdown.weightMultiplier || 1.0,
    vehicleTypeMultiplier: breakdown.vehicleMultiplier || 1.0,
    specialMultiplier: breakdown.specialMultiplier || 1.0,
    
    appliedSurcharges,
    
    driverCost: pricing.driverCost || 0,
    ourMargin: pricing.ourMargin || 0,
    ourMarginPercent: pricing.ourMarginPercent || 0,
    brokerPrice: pricing.ourBid || 0,
    
    minimumApplied: pricing.minimumApplied || false,
    minimumGuarantee: breakdown.minimumGuarantee || 0,
  };
  
  // Build final analysis
  const analysis: DispatchContextAnalysis = {
    version: '2.1',
    generatedAt: new Date().toISOString(),
    
    driverSelection,
    loadSuitability,
    timing,
    pricing: pricingAnalysis,
    
    flags: {
      hasWarnings: warnings.length > 0,
      hasBlockingIssues: blockingIssues.length > 0,
      warnings,
      blockingIssues,
    },
  };
  
  return analysis;
}
