import { GoogleGenerativeAI } from "@google/generative-ai";

const apiKey = process.env.GOOGLE_AI_API_KEY;

if (!apiKey) {
  console.warn("GOOGLE_AI_API_KEY not found in environment variables");
}

const genAI = apiKey ? new GoogleGenerativeAI(apiKey) : null;

export interface ParsedIntent {
  intent: string;
  offerId?: number | "latest";
  orderId?: string;
  location?: string;
  confidence: number;
}

export async function parseUserIntent(message: string): Promise<ParsedIntent> {
  if (!genAI) {
    throw new Error("Gemini API not configured");
  }

  const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash-001" });

  const prompt = `You are an AI assistant for a logistics TMS system. Analyze user requests and extract intent.

Example requests:
- "find trucks for offer #123" → intent: "match_vehicle", offerId: 123
- "find nearest truck for latest offer" → intent: "match_vehicle", offerId: "latest"
- "show route from Chicago to New York" → intent: "show_route", orderId: "TRK-CHI-NYC-001"
- "покажи самый длинный маршрут" → intent: "show_route", orderId: "longest"
- "track delivery from Dallas" → intent: "show_route", location: "Dallas"
- "show delivered order" → intent: "show_route", orderId: "delivered"
- "show statistics" → intent: "stats"

User request: "${message}"

Return ONLY JSON in this format:
{
  "intent": "match_vehicle" | "show_route" | "stats" | "unknown",
  "offerId": number | "latest" | null,
  "orderId": string | null,
  "location": string | null,
  "confidence": 0-100
}`;

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text();
    
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return { intent: "unknown", confidence: 0 };
    }

    const parsed = JSON.parse(jsonMatch[0]);
    return parsed;
  } catch (error) {
    console.error("Error parsing intent:", error);
    return { intent: "unknown", confidence: 0 };
  }
}

export interface VehicleMatch {
  id: number;
  makeModel: string;
  location: string;
  distance: number;
  capacity: number;
  status: string;
  score: number;
}

export async function rankVehicles(
  offer: any,
  vehicles: VehicleMatch[]
): Promise<Array<VehicleMatch & { reasoning: string }>> {
  console.log("[Gemini rankVehicles] Starting with", vehicles.length, "vehicles");
  
  if (!genAI) {
    console.error("[Gemini rankVehicles] ERROR: Gemini API not configured");
    throw new Error("Gemini API not configured");
  }

  if (vehicles.length === 0) {
    console.log("[Gemini rankVehicles] No vehicles to rank");
    return [];
  }

  const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash-001" });

  const prompt = `You are an AI logistics expert. Analyze the data and select the top 3 best vehicles for the offer.

OFFER:
- ID: ${offer.id}
- Route: ${offer.pickupCity || 'Unknown'} → ${offer.deliveryCity || 'Unknown'}
- Cargo: ${offer.cargoWeight || 0} lbs
- Type: ${offer.serviceType || 'standard'}

AVAILABLE VEHICLES (already filtered by distance and capacity):
${vehicles.map((v) => `
Vehicle ID: ${v.id}
   Model: ${v.makeModel}
   Location: ${v.location}
   Distance: ${v.distance} miles
   Capacity: ${v.capacity} lbs
   Status: ${v.status}
`).join('\n')}

Return ONLY a JSON array with top 3 vehicles and reasoning for each.
CRITICALLY IMPORTANT: use exact Vehicle IDs from the list above!

Example (with real IDs from the list):
[
  {
    "id": ${vehicles[0]?.id || 0},
    "reasoning": "Brief explanation of choice"
  },
  {
    "id": ${vehicles[1]?.id || 0},
    "reasoning": "Brief explanation of choice"
  }
]

Selection criteria:
1. Closest distance (most important)
2. Sufficient capacity
3. Availability status`;

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text();
    console.log("[Gemini rankVehicles] Raw response:", text.substring(0, 500));
    
    const jsonMatch = text.match(/\[[\s\S]*\]/);
    if (!jsonMatch) {
      console.log("[Gemini rankVehicles] No JSON array found in response, using fallback");
      return vehicles.slice(0, 3).map(v => ({
        ...v,
        reasoning: "Optimal choice based on distance and capacity"
      }));
    }

    const rankings: Array<{ id: number; reasoning: string }> = JSON.parse(jsonMatch[0]);
    console.log("[Gemini rankVehicles] Parsed rankings:", JSON.stringify(rankings));
    console.log("[Gemini rankVehicles] Available vehicle IDs:", vehicles.map(v => v.id));
    
    const matched = rankings.map(r => {
      const vehicle = vehicles.find(v => v.id === r.id);
      console.log(`[Gemini rankVehicles] Looking for vehicle ID ${r.id}, found:`, vehicle ? vehicle.location : 'NOT FOUND');
      return vehicle ? { ...vehicle, reasoning: r.reasoning } : null;
    }).filter(Boolean).slice(0, 3) as Array<VehicleMatch & { reasoning: string }>;
    
    console.log("[Gemini rankVehicles] Returning", matched.length, "matched vehicles");
    return matched;

  } catch (error) {
    console.error("[Gemini rankVehicles] Error:", error);
    return vehicles.slice(0, 3).map(v => ({
      ...v,
      reasoning: "Selected by baseline algorithm"
    }));
  }
}
