/**
 * AI Pricing Recommendations Service
 * 
 * Использует Gemini AI для анализа:
 * - Исторических данных (24,859 бидов)
 * - Текущих рыночных условий
 * - Вероятности выигрыша при разных ценах
 * - Конкурентных преимуществ
 */

import type { Offer, Vehicle } from "@shared/schema";
import type { PricingResult } from "./unified-pricing-engine";
import { GoogleGenerativeAI } from "@google/generative-ai";

/**
 * AI Pricing Recommendation
 */
export interface AIPricingRecommendation {
  // Recommended price
  recommendedPrice: number;
  
  // Win probability at this price (0-1)
  winProbability: number;
  
  // AI reasoning
  reasoning: string;
  
  // Price ranges analysis
  priceRanges: {
    conservative: number;  // High win probability, lower margin
    balanced: number;      // Balanced approach (recommended)
    aggressive: number;    // Lower win probability, higher margin
  };
  
  // Confidence in recommendation
  confidence: 'HIGH' | 'MEDIUM' | 'LOW';
  
  // Key insights
  insights: string[];
}

/**
 * AI Pricing Recommendations Service
 */
export class AIPricingRecommendations {
  
  private static genAI: GoogleGenerativeAI | null = null;
  
  /**
   * Initialize Gemini AI
   */
  private static getGenAI(): GoogleGenerativeAI {
    if (!this.genAI) {
      const apiKey = process.env.GOOGLE_AI_API_KEY;
      if (!apiKey) {
        throw new Error("GOOGLE_AI_API_KEY not configured");
      }
      this.genAI = new GoogleGenerativeAI(apiKey);
    }
    return this.genAI;
  }
  
  /**
   * Get AI pricing recommendation
   * @param offer - Freight offer
   * @param vehicle - Vehicle to assign
   * @param baselinePricing - Pricing from Unified Engine
   * @returns AI recommendation with reasoning
   */
  static async getRecommendation(
    offer: Offer,
    vehicle: Vehicle,
    baselinePricing: PricingResult
  ): Promise<AIPricingRecommendation> {
    
    try {
      const genAI = this.getGenAI();
      const model = genAI.getGenerativeModel({ model: "gemini-1.5-pro" });
      
      // Build analysis prompt
      const prompt = this.buildAnalysisPrompt(offer, vehicle, baselinePricing);
      
      // Get AI analysis
      const result = await model.generateContent(prompt);
      const response = result.response.text();
      
      // Parse AI response
      const recommendation = this.parseAIResponse(response, baselinePricing);
      
      return recommendation;
      
    } catch (error) {
      console.error('[AI Pricing] Error getting AI recommendation:', error);
      
      // Fallback: return baseline pricing with low confidence
      return {
        recommendedPrice: baselinePricing.ourBid,
        winProbability: 0.5,
        reasoning: 'Using baseline calculation (AI unavailable)',
        priceRanges: {
          conservative: baselinePricing.ourBid * 0.95,
          balanced: baselinePricing.ourBid,
          aggressive: baselinePricing.ourBid * 1.10,
        },
        confidence: 'LOW',
        insights: ['AI analysis unavailable - using baseline calculation'],
      };
    }
  }
  
  /**
   * Build analysis prompt for Gemini
   */
  private static buildAnalysisPrompt(
    offer: Offer,
    vehicle: Vehicle,
    baseline: PricingResult
  ): string {
    
    // Extract key offer details
    const offerDetails = {
      distance: offer.distanceMiles || 0,
      weight: offer.cargoWeight || 0,
      vehicleType: offer.vehicleRequired || 'CARGO_VAN',
      pickup: `${offer.pickupCity}, ${offer.pickupState}`,
      delivery: `${offer.deliveryCity}, ${offer.deliveryState}`,
      isFragile: offer.isFragile || false,
      isRefrigerated: offer.isRefrigerated || false,
      isUrgent: offer.isUrgent || false,
      isHazmat: offer.isHazmat || false,
    };
    
    // Extract baseline pricing
    const baselineDetails = {
      driverCost: baseline.driverCost,
      ourBid: baseline.ourBid,
      ourMargin: baseline.ourMargin,
      ourMarginPercent: baseline.ourMarginPercent,
      effectiveRate: baseline.effectiveRatePerMile,
      minimumApplied: baseline.minimumApplied,
    };
    
    // Extract vehicle details
    const vehicleDetails = {
      type: vehicle.vehicleType,
      currentLocation: vehicle.location || 'Unknown',
      status: vehicle.status,
    };
    
    return `You are an expert freight pricing analyst with access to 24,859 historical bid records from the American logistics market.

OFFER DETAILS:
- Route: ${offerDetails.pickup} → ${offerDetails.delivery}
- Distance: ${offerDetails.distance} miles
- Weight: ${offerDetails.weight} lbs
- Vehicle Required: ${offerDetails.vehicleType}
- Special Requirements: ${this.formatSpecialRequirements(offerDetails)}

VEHICLE DETAILS:
- Type: ${vehicleDetails.type}
- Current Location: ${vehicleDetails.currentLocation}
- Status: ${vehicleDetails.status}

BASELINE PRICING (from Unified Pricing Engine v2.0):
- Driver Cost: $${baselineDetails.driverCost.toFixed(2)}
- Our Bid: $${baselineDetails.ourBid.toFixed(2)}
- Our Margin: $${baselineDetails.ourMargin.toFixed(2)} (${baselineDetails.ourMarginPercent.toFixed(1)}%)
- Effective Rate: $${baselineDetails.effectiveRate.toFixed(2)}/mile
- Minimum Applied: ${baselineDetails.minimumApplied ? 'Yes' : 'No'}

HISTORICAL MARKET DATA (from 24,859 bids):
- Short hauls (0-100 mi): $3.49/mile average
- Medium hauls (100-500 mi): $0.98/mile average
- Long hauls (500-1000 mi): $0.69/mile average
- Very long hauls (1000+ mi): $0.66/mile average

YOUR TASK:
Analyze this freight offer and provide a pricing recommendation that maximizes our chances of winning while maintaining healthy margins.

Consider:
1. Market rates for this distance range
2. Special requirements impact on competitiveness
3. Vehicle availability and positioning
4. Optimal margin for this type of haul
5. Win probability at different price points

Respond in the following JSON format (ONLY JSON, no other text):
{
  "recommendedPrice": <number>,
  "winProbability": <0-1>,
  "reasoning": "<2-3 sentences explaining your recommendation>",
  "priceRanges": {
    "conservative": <number>,
    "balanced": <number>,
    "aggressive": <number>
  },
  "confidence": "<HIGH|MEDIUM|LOW>",
  "insights": [
    "<insight 1>",
    "<insight 2>",
    "<insight 3>"
  ]
}

IMPORTANT:
- recommendedPrice should be our final bid to broker (including our margin)
- winProbability: 0.7-0.9 = high chance, 0.5-0.7 = medium, 0.3-0.5 = low
- conservative = higher win probability, lower margin (baseline - 5%)
- balanced = optimal balance (recommended)
- aggressive = lower win probability, higher margin (baseline + 10%)
- Keep reasoning concise and actionable
- Provide 3 specific insights based on market analysis`;
  }
  
  /**
   * Format special requirements for prompt
   */
  private static formatSpecialRequirements(offer: any): string {
    const requirements: string[] = [];
    if (offer.isFragile) requirements.push('Fragile');
    if (offer.isRefrigerated) requirements.push('Refrigerated');
    if (offer.isUrgent) requirements.push('Urgent');
    if (offer.isHazmat) requirements.push('Hazmat');
    return requirements.length > 0 ? requirements.join(', ') : 'None';
  }
  
  /**
   * Parse AI response into structured recommendation
   */
  private static parseAIResponse(
    response: string,
    baseline: PricingResult
  ): AIPricingRecommendation {
    
    try {
      // Extract JSON from response (AI might add markdown code blocks)
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('No JSON found in AI response');
      }
      
      const parsed = JSON.parse(jsonMatch[0]);
      
      // Validate and normalize
      return {
        recommendedPrice: Number(parsed.recommendedPrice) || baseline.ourBid,
        winProbability: Math.max(0, Math.min(1, Number(parsed.winProbability) || 0.5)),
        reasoning: String(parsed.reasoning || 'AI analysis completed'),
        priceRanges: {
          conservative: Number(parsed.priceRanges?.conservative) || baseline.ourBid * 0.95,
          balanced: Number(parsed.priceRanges?.balanced) || baseline.ourBid,
          aggressive: Number(parsed.priceRanges?.aggressive) || baseline.ourBid * 1.10,
        },
        confidence: this.validateConfidence(parsed.confidence),
        insights: Array.isArray(parsed.insights) ? parsed.insights.slice(0, 3) : ['AI analysis completed'],
      };
      
    } catch (error) {
      console.error('[AI Pricing] Error parsing AI response:', error);
      
      // Fallback to baseline with adjustments
      return {
        recommendedPrice: baseline.ourBid,
        winProbability: 0.5,
        reasoning: 'Using baseline pricing (AI parsing failed)',
        priceRanges: {
          conservative: baseline.ourBid * 0.95,
          balanced: baseline.ourBid,
          aggressive: baseline.ourBid * 1.10,
        },
        confidence: 'LOW',
        insights: ['Baseline pricing applied'],
      };
    }
  }
  
  /**
   * Validate confidence level
   */
  private static validateConfidence(value: any): 'HIGH' | 'MEDIUM' | 'LOW' {
    const normalized = String(value || '').toUpperCase();
    if (normalized === 'HIGH' || normalized === 'MEDIUM' || normalized === 'LOW') {
      return normalized as 'HIGH' | 'MEDIUM' | 'LOW';
    }
    return 'MEDIUM';
  }
}
