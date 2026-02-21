/**
 * US Airport Zipcodes Reference
 * Top 50 busiest US airports with their associated zipcodes
 * Used for airport premium calculation in pricing engine
 */

export const AIRPORT_ZIPCODES: Record<string, { code: string; name: string }> = {
  // Atlanta (ATL) - Hartsfield-Jackson
  '30320': { code: 'ATL', name: 'Atlanta Hartsfield-Jackson' },
  '30337': { code: 'ATL', name: 'Atlanta Hartsfield-Jackson' },
  
  // Los Angeles (LAX)
  '90045': { code: 'LAX', name: 'Los Angeles International' },
  '90009': { code: 'LAX', name: 'Los Angeles International' },
  '90080': { code: 'LAX', name: 'Los Angeles International' },
  
  // Chicago O'Hare (ORD)
  '60666': { code: 'ORD', name: 'Chicago O\'Hare' },
  '60018': { code: 'ORD', name: 'Chicago O\'Hare' },
  
  // Chicago Midway (MDW)
  '60638': { code: 'MDW', name: 'Chicago Midway' },
  
  // Dallas/Fort Worth (DFW)
  '75261': { code: 'DFW', name: 'Dallas/Fort Worth' },
  '75038': { code: 'DFW', name: 'Dallas/Fort Worth' },
  '76155': { code: 'DFW', name: 'Dallas/Fort Worth' },
  
  // Dallas Love (DAL)
  '75235': { code: 'DAL', name: 'Dallas Love Field' },
  
  // Denver (DEN)
  '80249': { code: 'DEN', name: 'Denver International' },
  
  // New York JFK
  '11430': { code: 'JFK', name: 'New York JFK' },
  
  // New York LaGuardia (LGA)
  '11371': { code: 'LGA', name: 'New York LaGuardia' },
  
  // Newark (EWR)
  '07114': { code: 'EWR', name: 'Newark Liberty' },
  
  // San Francisco (SFO)
  '94128': { code: 'SFO', name: 'San Francisco International' },
  
  // Seattle (SEA)
  '98158': { code: 'SEA', name: 'Seattle-Tacoma' },
  '98188': { code: 'SEA', name: 'Seattle-Tacoma' },
  
  // Las Vegas (LAS)
  '89119': { code: 'LAS', name: 'Las Vegas McCarran' },
  '89111': { code: 'LAS', name: 'Las Vegas McCarran' },
  
  // Orlando (MCO)
  '32827': { code: 'MCO', name: 'Orlando International' },
  '32822': { code: 'MCO', name: 'Orlando International' },
  
  // Miami (MIA)
  '33126': { code: 'MIA', name: 'Miami International' },
  '33142': { code: 'MIA', name: 'Miami International' },
  
  // Fort Lauderdale (FLL)
  '33315': { code: 'FLL', name: 'Fort Lauderdale' },
  
  // Phoenix (PHX)
  '85034': { code: 'PHX', name: 'Phoenix Sky Harbor' },
  
  // Houston George Bush (IAH)
  '77032': { code: 'IAH', name: 'Houston George Bush' },
  '77205': { code: 'IAH', name: 'Houston George Bush' },
  
  // Houston Hobby (HOU)
  '77061': { code: 'HOU', name: 'Houston Hobby' },
  
  // Boston (BOS)
  '02128': { code: 'BOS', name: 'Boston Logan' },
  
  // Minneapolis (MSP)
  '55111': { code: 'MSP', name: 'Minneapolis-St. Paul' },
  
  // Detroit (DTW)
  '48242': { code: 'DTW', name: 'Detroit Metro' },
  
  // Philadelphia (PHL)
  '19153': { code: 'PHL', name: 'Philadelphia International' },
  
  // Charlotte (CLT)
  '28208': { code: 'CLT', name: 'Charlotte Douglas' },
  
  // San Diego (SAN)
  '92101': { code: 'SAN', name: 'San Diego International' },
  
  // Tampa (TPA)
  '33607': { code: 'TPA', name: 'Tampa International' },
  
  // Baltimore (BWI)
  '21240': { code: 'BWI', name: 'Baltimore-Washington' },
  
  // Washington Dulles (IAD)
  '20166': { code: 'IAD', name: 'Washington Dulles' },
  
  // Washington Reagan (DCA)
  '22202': { code: 'DCA', name: 'Washington Reagan' },
  
  // Salt Lake City (SLC)
  '84116': { code: 'SLC', name: 'Salt Lake City' },
  
  // Nashville (BNA)
  '37214': { code: 'BNA', name: 'Nashville' },
  
  // Austin (AUS)
  '78719': { code: 'AUS', name: 'Austin-Bergstrom' },
  
  // Portland (PDX)
  '97218': { code: 'PDX', name: 'Portland International' },
  
  // San Jose (SJC)
  '95110': { code: 'SJC', name: 'San Jose International' },
  
  // St. Louis (STL)
  '63145': { code: 'STL', name: 'St. Louis Lambert' },
  
  // Kansas City (MCI)
  '64153': { code: 'MCI', name: 'Kansas City International' },
  
  // Raleigh-Durham (RDU)
  '27560': { code: 'RDU', name: 'Raleigh-Durham' },
  
  // Cleveland (CLE)
  '44135': { code: 'CLE', name: 'Cleveland Hopkins' },
  
  // Pittsburgh (PIT)
  '15231': { code: 'PIT', name: 'Pittsburgh International' },
  
  // Cincinnati (CVG)
  '41018': { code: 'CVG', name: 'Cincinnati/Northern Kentucky' },
  
  // Indianapolis (IND)
  '46241': { code: 'IND', name: 'Indianapolis International' },
  
  // Columbus (CMH)
  '43219': { code: 'CMH', name: 'Columbus John Glenn' },
  
  // Memphis (MEM)
  '38118': { code: 'MEM', name: 'Memphis International' },
  
  // Louisville (SDF)
  '40209': { code: 'SDF', name: 'Louisville International' },
  
  // Oakland (OAK)
  '94621': { code: 'OAK', name: 'Oakland International' },
  
  // Honolulu (HNL)
  '96819': { code: 'HNL', name: 'Honolulu International' },
  
  // Anchorage (ANC)
  '99502': { code: 'ANC', name: 'Anchorage International' },
};

/**
 * Check if a zipcode is associated with an airport
 */
export function isAirportZipcode(zipcode: string | null | undefined): { 
  isAirport: boolean; 
  code?: string; 
  name?: string;
} {
  if (!zipcode) {
    return { isAirport: false };
  }
  
  const normalized = zipcode.trim().substring(0, 5);
  const airport = AIRPORT_ZIPCODES[normalized];
  
  if (airport) {
    return { 
      isAirport: true, 
      code: airport.code, 
      name: airport.name 
    };
  }
  
  return { isAirport: false };
}

/**
 * Check if either pickup or delivery is at an airport
 */
export function hasAirportLocation(
  pickupZip: string | null | undefined,
  deliveryZip: string | null | undefined
): { 
  hasAirport: boolean; 
  pickupAirport?: { code: string; name: string };
  deliveryAirport?: { code: string; name: string };
} {
  const pu = isAirportZipcode(pickupZip);
  const del = isAirportZipcode(deliveryZip);
  
  return {
    hasAirport: pu.isAirport || del.isAirport,
    pickupAirport: pu.isAirport ? { code: pu.code!, name: pu.name! } : undefined,
    deliveryAirport: del.isAirport ? { code: del.code!, name: del.name! } : undefined,
  };
}
