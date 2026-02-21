/**
 * Vehicle Dimensions Parser & Cargo Fit Validation
 * Parses vehicle.size field (e.g., "630x110x130") into dimensions
 * and validates cargo fit
 */

export interface VehicleDimensions {
  length: number;  // inches
  width: number;   // inches
  height: number;  // inches
  valid: boolean;
}

export interface CargoDimensions {
  length: number;  // inches
  width: number;   // inches
  height: number;  // inches
}

export interface FitResult {
  fits: boolean;
  tightFit: boolean;  // margin ≤ 2 inches on any dimension
  margins: {
    length: number;
    width: number;
    height: number;
  };
  issues: string[];
}

export interface WeightResult {
  fits: boolean;
  utilization: number;  // percentage
  margin: number;       // lbs remaining
  issue?: string;
}

/**
 * Parse vehicle size string into dimensions
 * Format: "LxWxH" in inches, e.g., "630x110x130"
 */
export function parseVehicleDimensions(sizeStr: string | null | undefined): VehicleDimensions {
  if (!sizeStr) {
    return { length: 0, width: 0, height: 0, valid: false };
  }
  
  const normalized = sizeStr.trim().toLowerCase();
  
  // Match pattern: "630x110x130" or "630 x 110 x 130"
  const match = normalized.match(/^(\d+(?:\.\d+)?)\s*[x×]\s*(\d+(?:\.\d+)?)\s*[x×]\s*(\d+(?:\.\d+)?)$/);
  
  if (!match) {
    return { length: 0, width: 0, height: 0, valid: false };
  }
  
  return {
    length: parseFloat(match[1]),
    width: parseFloat(match[2]),
    height: parseFloat(match[3]),
    valid: true,
  };
}

/**
 * Check if cargo fits in vehicle
 * Returns fit status and margin analysis
 */
export function checkCargoFit(
  vehicleSize: string | null | undefined,
  cargoLength: number | null | undefined,
  cargoWidth: number | null | undefined,
  cargoHeight: number | null | undefined
): FitResult {
  const vehicle = parseVehicleDimensions(vehicleSize);
  const issues: string[] = [];
  
  if (!vehicle.valid) {
    return {
      fits: true, // assume fits if no vehicle dimensions
      tightFit: false,
      margins: { length: 0, width: 0, height: 0 },
      issues: ['Vehicle dimensions unknown'],
    };
  }
  
  const cargo: CargoDimensions = {
    length: cargoLength || 0,
    width: cargoWidth || 0,
    height: cargoHeight || 0,
  };
  
  // If no cargo dimensions, assume it fits
  if (cargo.length === 0 && cargo.width === 0 && cargo.height === 0) {
    return {
      fits: true,
      tightFit: false,
      margins: { length: vehicle.length, width: vehicle.width, height: vehicle.height },
      issues: ['Cargo dimensions unknown'],
    };
  }
  
  const margins = {
    length: vehicle.length - cargo.length,
    width: vehicle.width - cargo.width,
    height: vehicle.height - cargo.height,
  };
  
  // Check each dimension
  if (margins.length < 0) {
    issues.push(`Length won't fit: ${cargo.length}" cargo > ${vehicle.length}" vehicle (${Math.abs(margins.length)}" over)`);
  }
  if (margins.width < 0) {
    issues.push(`Width won't fit: ${cargo.width}" cargo > ${vehicle.width}" vehicle (${Math.abs(margins.width)}" over)`);
  }
  if (margins.height < 0) {
    issues.push(`Height won't fit: ${cargo.height}" cargo > ${vehicle.height}" vehicle (${Math.abs(margins.height)}" over)`);
  }
  
  const fits = margins.length >= 0 && margins.width >= 0 && margins.height >= 0;
  
  // Check for tight fit (≤2 inches margin on any dimension with cargo)
  const tightFit = fits && (
    (cargo.length > 0 && margins.length <= 2 && margins.length >= 0) ||
    (cargo.width > 0 && margins.width <= 2 && margins.width >= 0) ||
    (cargo.height > 0 && margins.height <= 2 && margins.height >= 0)
  );
  
  if (tightFit && fits) {
    issues.push('Tight fit warning: ≤2" margin on one or more dimensions');
  }
  
  return { fits, tightFit, margins, issues };
}

/**
 * Check if vehicle can handle cargo weight
 */
export function checkCargoWeight(
  vehiclePayloadLbs: number | null | undefined,
  cargoWeightLbs: number | null | undefined
): WeightResult {
  const capacity = vehiclePayloadLbs || 0;
  const cargo = cargoWeightLbs || 0;
  
  if (capacity === 0) {
    return {
      fits: true,
      utilization: 0,
      margin: 0,
      issue: 'Vehicle capacity unknown',
    };
  }
  
  if (cargo === 0) {
    return {
      fits: true,
      utilization: 0,
      margin: capacity,
      issue: 'Cargo weight unknown',
    };
  }
  
  const utilization = (cargo / capacity) * 100;
  const margin = capacity - cargo;
  const fits = margin >= 0;
  
  let issue: string | undefined;
  if (!fits) {
    issue = `Overweight: ${cargo.toLocaleString()} lbs cargo > ${capacity.toLocaleString()} lbs capacity (+${Math.abs(margin).toLocaleString()} lbs over)`;
  } else if (utilization > 90) {
    issue = `Heavy load: ${utilization.toFixed(0)}% capacity utilization`;
  }
  
  return { fits, utilization, margin, issue };
}

/**
 * Estimate drive time based on distance
 * Uses average highway speed of 55 mph
 */
export function estimateDriveTimeHours(distanceMiles: number): number {
  const avgSpeedMph = 55;
  return distanceMiles / avgSpeedMph;
}

/**
 * Check if solo driver can complete the route within HOS limits
 * Solo drivers: max 11 hours driving per day
 */
export function checkSoloDriverFeasibility(
  distanceMiles: number,
  driverType: string | null | undefined
): { feasible: boolean; driveTimeHours: number; issue?: string } {
  const driveTimeHours = estimateDriveTimeHours(distanceMiles);
  const maxSoloDrivingHours = 11; // HOS limit
  const longHaulThreshold = 8; // hours
  
  const isSolo = !driverType || driverType === 'solo';
  
  if (isSolo && driveTimeHours > maxSoloDrivingHours) {
    return {
      feasible: false,
      driveTimeHours,
      issue: `Solo driver cannot complete: ${driveTimeHours.toFixed(1)}h drive exceeds ${maxSoloDrivingHours}h HOS limit`,
    };
  }
  
  if (isSolo && driveTimeHours > longHaulThreshold) {
    return {
      feasible: true,
      driveTimeHours,
      issue: `Solo long-haul: ${driveTimeHours.toFixed(1)}h drive (premium applies)`,
    };
  }
  
  return {
    feasible: true,
    driveTimeHours,
  };
}

/**
 * Check if delivery can be made with 1 hour buffer at pickup
 */
export function checkTimingFeasibility(
  distanceMiles: number,
  pickupTime: string | null | undefined,
  deliveryTime: string | null | undefined,
  bufferHours: number = 1
): { feasible: boolean; arrivalTime?: number; deadline?: number; issue?: string } {
  const driveTimeHours = estimateDriveTimeHours(distanceMiles);
  
  // Parse times (simplified - just get start hour of pickup and end hour of delivery)
  const pickupHour = parseTimeHour(pickupTime, false);
  const deliveryDeadline = parseTimeHour(deliveryTime, true);
  
  if (pickupHour === null || deliveryDeadline === null) {
    return { feasible: true, issue: 'Time windows unknown' };
  }
  
  // Calculate arrival: pickup start + buffer + drive time
  const arrivalTime = pickupHour + bufferHours + driveTimeHours;
  
  if (arrivalTime > deliveryDeadline) {
    const shortfall = arrivalTime - deliveryDeadline;
    return {
      feasible: false,
      arrivalTime,
      deadline: deliveryDeadline,
      issue: `Won't make delivery: arrival ${formatHour(arrivalTime)} > deadline ${formatHour(deliveryDeadline)} (${shortfall.toFixed(1)}h short with ${bufferHours}h buffer)`,
    };
  }
  
  return {
    feasible: true,
    arrivalTime,
    deadline: deliveryDeadline,
  };
}

/**
 * Parse hour from time string
 */
function parseTimeHour(timeStr: string | null | undefined, getEndTime = false): number | null {
  if (!timeStr) return null;
  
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
 * Format hour number as time string
 */
function formatHour(hour: number): string {
  const h = Math.floor(hour);
  const m = Math.round((hour - h) * 60);
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
}

/**
 * Check if pickup/delivery is same-day
 */
export function isSameDay(
  pickupDate: Date | null | undefined,
  deliveryDate: Date | null | undefined
): boolean {
  if (!pickupDate || !deliveryDate) return false;
  
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const pu = new Date(pickupDate);
  pu.setHours(0, 0, 0, 0);
  
  const del = new Date(deliveryDate);
  del.setHours(0, 0, 0, 0);
  
  // Both pickup and delivery are today
  return pu.getTime() === today.getTime() && del.getTime() === today.getTime();
}

/**
 * Check if delivery time suggests ASAP/Direct urgency
 */
export function isASAPDirect(
  pickupTime: string | null | undefined,
  deliveryTime: string | null | undefined
): boolean {
  const timeStr = `${pickupTime || ''} ${deliveryTime || ''}`.toLowerCase();
  
  // Check for ASAP/Direct keywords
  if (timeStr.includes('asap') || timeStr.includes('direct') || timeStr.includes('urgent')) {
    return true;
  }
  
  // Check for narrow window (≤2 hours)
  if (pickupTime) {
    const rangeParts = pickupTime.split(/[-–]/);
    if (rangeParts.length === 2) {
      const startHour = parseTimeHour(rangeParts[0].trim());
      const endHour = parseTimeHour(rangeParts[1].trim());
      if (startHour !== null && endHour !== null && (endHour - startHour) <= 2) {
        return true;
      }
    }
  }
  
  return false;
}
