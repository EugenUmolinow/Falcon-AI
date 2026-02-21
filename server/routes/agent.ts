import { Router } from "express";
import { db } from "../db";
import { offers, vehicles, orders, drivers, organizations } from "@shared/schema";
import { eq, and, sql, desc, or, like } from "drizzle-orm";
import { parseUserIntent, rankVehicles, type VehicleMatch } from "../services/gemini";
import { calculateDistance } from "../lib/distance";
import { getGeminiService } from "../services/gemini-ai-service";

const router = Router();

// Type for chat history messages
interface ChatHistoryMessage {
  role: 'user' | 'assistant';
  content: string;
}

router.post("/chat", async (req, res) => {
  try {
    // Require authentication for AI agent chat, especially for driver/vehicle assignment operations
    if (!req.session?.userId) {
      return res.status(401).json({ 
        error: "Authentication required",
        message: "Please log in to use the AI agent"
      });
    }

    const { message, history = [] } = req.body as { message: string; history?: ChatHistoryMessage[] };
    console.log("[AI Agent] Received message:", message, "| History length:", history.length);

    if (!message || typeof message !== "string") {
      return res.status(400).json({ error: "Message is required" });
    }

    const geminiService = getGeminiService();
    const driverCommand = await geminiService.parseUserCommand(message);
    console.log("[AI Agent] Parsed driver command:", driverCommand);

    if (driverCommand.intent === "supplement_driver_profile") {
      return res.json({
        message: `I can help supplement driver profile for: ${driverCommand.driverIdentifier}`,
        driverIntent: {
          type: "supplement_driver_profile",
          driverIdentifier: driverCommand.driverIdentifier,
        }
      });
    }

    if (driverCommand.intent === "update_driver_data") {
      return res.json({
        message: `I can update driver ${driverCommand.driverIdentifier} with these changes: ${JSON.stringify(driverCommand.updates)}`,
        driverIntent: {
          type: "update_driver_data",
          driverIdentifier: driverCommand.driverIdentifier,
          updates: driverCommand.updates,
        }
      });
    }

    if (driverCommand.intent === "assign_vehicle_to_driver") {
      console.log("[AI Agent] Processing assign_vehicle_to_driver intent");
      
      const vehicleId = parseInt(driverCommand.vehicleIdentifier || "0");
      const driverIdentifier = driverCommand.driverIdentifier;

      if (!vehicleId || !driverIdentifier) {
        return res.status(400).json({
          error: "Both vehicle ID and driver identifier are required",
          message: "Please specify which vehicle to assign and which driver. Example: 'assign vehicle #5 to driver John'"
        });
      }

      // Find vehicle
      const [vehicle] = await db.select()
        .from(vehicles)
        .where(eq(vehicles.id, vehicleId))
        .limit(1);

      if (!vehicle) {
        return res.status(404).json({
          error: "Vehicle not found",
          message: `Vehicle #${vehicleId} was not found in the system`
        });
      }

      // Find driver by name or ID
      let driver;
      const driverIdMatch = driverIdentifier.match(/#?(\d+)/);
      
      if (driverIdMatch) {
        const driverId = parseInt(driverIdMatch[1]);
        [driver] = await db.select()
          .from(drivers)
          .where(eq(drivers.id, driverId))
          .limit(1);
      } else {
        const driverName = driverIdentifier.toLowerCase();
        const allDrivers = await db.select().from(drivers);
        driver = allDrivers.find(d => 
          `${d.firstName} ${d.lastName}`.toLowerCase().includes(driverName)
        );
      }

      if (!driver) {
        return res.status(404).json({
          error: "Driver not found",
          message: `Driver "${driverIdentifier}" was not found in the system`
        });
      }

      // Assign vehicle to driver
      await db.update(drivers)
        .set({ 
          currentVehicleId: vehicleId,
          updatedAt: new Date()
        })
        .where(eq(drivers.id, driver.id));

      console.log(`[AI Agent] Assigned vehicle #${vehicleId} to driver #${driver.id}`);

      return res.json({
        message: `Successfully assigned vehicle #${vehicleId} (${vehicle.makeModel || vehicle.company}) to driver ${driver.firstName} ${driver.lastName}`,
        assignment: {
          driverId: driver.id,
          driverName: `${driver.firstName} ${driver.lastName}`,
          vehicleId: vehicle.id,
          vehicleName: vehicle.makeModel || vehicle.company
        }
      });
    }

    if (driverCommand.intent === "unassign_vehicle_from_driver") {
      console.log("[AI Agent] Processing unassign_vehicle_from_driver intent");
      
      const driverIdentifier = driverCommand.driverIdentifier;

      if (!driverIdentifier) {
        return res.status(400).json({
          error: "Driver identifier is required",
          message: "Please specify which driver. Example: 'unassign vehicle from driver John'"
        });
      }

      // Find driver by name or ID
      let driver;
      const driverIdMatch = driverIdentifier.match(/#?(\d+)/);
      
      if (driverIdMatch) {
        const driverId = parseInt(driverIdMatch[1]);
        [driver] = await db.select()
          .from(drivers)
          .where(eq(drivers.id, driverId))
          .limit(1);
      } else {
        const driverName = driverIdentifier.toLowerCase();
        const allDrivers = await db.select().from(drivers);
        driver = allDrivers.find(d => 
          `${d.firstName} ${d.lastName}`.toLowerCase().includes(driverName)
        );
      }

      if (!driver) {
        return res.status(404).json({
          error: "Driver not found",
          message: `Driver "${driverIdentifier}" was not found in the system`
        });
      }

      if (!driver.currentVehicleId) {
        return res.json({
          message: `Driver ${driver.firstName} ${driver.lastName} does not have an assigned vehicle`,
          driver: {
            id: driver.id,
            name: `${driver.firstName} ${driver.lastName}`
          }
        });
      }

      const previousVehicleId = driver.currentVehicleId;

      // Unassign vehicle
      await db.update(drivers)
        .set({ 
          currentVehicleId: null,
          updatedAt: new Date()
        })
        .where(eq(drivers.id, driver.id));

      console.log(`[AI Agent] Unassigned vehicle #${previousVehicleId} from driver #${driver.id}`);

      return res.json({
        message: `Successfully unassigned vehicle from driver ${driver.firstName} ${driver.lastName}`,
        unassignment: {
          driverId: driver.id,
          driverName: `${driver.firstName} ${driver.lastName}`,
          previousVehicleId
        }
      });
    }

    if (driverCommand.intent === "onboard_vehicle") {
      console.log("[AI Agent] Processing onboard_vehicle intent");
      
      return res.json({
        message: "I can help you onboard a new vehicle. Please upload the vehicle documents (registration, insurance, VIN plate photo).",
        vehicleIntent: {
          type: "onboard_vehicle"
        }
      });
    }

    const parsed = await parseUserIntent(message);
    console.log("[AI Agent] Parsed intent:", parsed);

    if (parsed.intent === "match_vehicle") {
      let targetOfferId = parsed.offerId;

      if (targetOfferId === "latest" || targetOfferId === undefined) {
        const latestOffer = await db.select()
          .from(offers)
          .orderBy(sql`${offers.id} DESC`)
          .limit(1);

        if (latestOffer.length === 0) {
          return res.json({
            message: "No offers found in the system.",
            matches: [],
          });
        }

        targetOfferId = latestOffer[0].id;
      }

      if (typeof targetOfferId !== "number") {
        return res.json({
          message: "Cannot determine offer ID from your request. Try specifying a specific number, for example: 'find trucks for offer #1'",
          matches: [],
        });
      }

      const [offer] = await db.select()
        .from(offers)
        .where(eq(offers.id, targetOfferId))
        .limit(1);

      if (!offer) {
        return res.json({
          message: `Offer #${targetOfferId} not found.`,
          matches: [],
        });
      }

      if (!offer.pickupLat || !offer.pickupLng) {
        return res.json({
          message: `Offer #${targetOfferId} has no GPS coordinates. Cannot find vehicles.`,
          matches: [],
        });
      }

      const allVehicles = await db.select()
        .from(vehicles)
        .where(eq(vehicles.status, "available"));

      console.log(`[AI Agent] Found ${allVehicles.length} available vehicles`);
      console.log(`[AI Agent] Offer #${targetOfferId} pickup: ${offer.pickupLat}, ${offer.pickupLng}, cargo: ${offer.cargoWeight} lbs`);

      const vehiclesWithDistance: VehicleMatch[] = allVehicles
        .map(v => ({
          id: v.id,
          makeModel: v.makeModel || "Unknown",
          location: v.location || "Unknown",
          distance: Math.round(calculateDistance(
            offer.pickupLat!,
            offer.pickupLng!,
            v.lat,
            v.lng
          )),
          capacity: v.payloadLbs || 0,
          status: v.status || "available",
          score: 0,
        }))
        .filter(v => v.distance < 200 && v.capacity >= (offer.cargoWeight || 0))
        .sort((a, b) => a.distance - b.distance)
        .slice(0, 10);

      console.log(`[AI Agent] After filtering: ${vehiclesWithDistance.length} vehicles within 200 miles`);
      if (vehiclesWithDistance.length > 0) {
        console.log(`[AI Agent] Closest vehicle: ${vehiclesWithDistance[0].location} at ${vehiclesWithDistance[0].distance} miles`);
      }

      if (vehiclesWithDistance.length === 0) {
        return res.json({
          message: `No suitable vehicles found within 200 miles with sufficient capacity for offer #${targetOfferId}.`,
          matches: [],
        });
      }

      console.log(`[AI Agent] Calling rankVehicles with ${vehiclesWithDistance.length} candidates`);
      const topMatches = await rankVehicles(offer, vehiclesWithDistance);
      console.log(`[AI Agent] rankVehicles returned ${topMatches.length} matches`);

      return res.json({
        message: `Found ${topMatches.length} matching vehicles for offer #${targetOfferId}:`,
        matches: topMatches,
      });

    } else if (parsed.intent === "show_route") {
      console.log("[AI Agent] Processing show_route intent:", parsed);

      let targetOrder = null;

      // Handle special keywords
      if (parsed.orderId === "longest") {
        const ordersResult = await db.select()
          .from(orders)
          .orderBy(desc(orders.distanceLeftMiles))
          .limit(1);
        targetOrder = ordersResult[0];
      } else if (parsed.orderId === "delivered") {
        const ordersResult = await db.select()
          .from(orders)
          .where(eq(orders.status, 'delivered'))
          .limit(1);
        targetOrder = ordersResult[0];
      } else if (parsed.orderId) {
        // Direct orderId lookup
        const ordersResult = await db.select()
          .from(orders)
          .where(eq(orders.orderNumber, parsed.orderId))
          .limit(1);
        targetOrder = ordersResult[0];
      } else if (parsed.location) {
        // Search by location (pickup or delivery)
        const ordersResult = await db.select()
          .from(orders)
          .where(
            or(
              like(orders.pickupAddress, `%${parsed.location}%`),
              like(orders.deliveryAddress, `%${parsed.location}%`)
            )
          )
          .limit(1);
        targetOrder = ordersResult[0];
      } else {
        // Default: show first active delivery
        const ordersResult = await db.select()
          .from(orders)
          .where(eq(orders.status, 'in_transit'))
          .limit(1);
        targetOrder = ordersResult[0];
      }

      if (!targetOrder) {
        return res.json({
          message: "No matching route found. Try: 'show route from Chicago to New York'",
          matches: [],
        });
      }

      console.log(`[AI Agent] Found order: ${targetOrder.orderNumber} (${targetOrder.pickupAddress} → ${targetOrder.deliveryAddress})`);

      return res.json({
        message: `Opening ${targetOrder.pickupAddress} → ${targetOrder.deliveryAddress} delivery route...`,
        matches: [],
        action: {
          type: "navigate_tracking",
          orderId: targetOrder.orderNumber,
          orderData: {
            id: targetOrder.id,
            orderNumber: targetOrder.orderNumber,
            pickupAddress: targetOrder.pickupAddress,
            deliveryAddress: targetOrder.deliveryAddress,
            status: targetOrder.status,
            distanceLeftMiles: targetOrder.distanceLeftMiles,
          }
        }
      });

    } else {
      // Unknown intent - use general chat with Gemini
      console.log("[AI Agent] Unknown intent, falling back to general chat");
      
      // Get TMS context for better responses
      const organizationId = req.session?.organizationId;
      let tmsContext: {
        totalVehicles?: number;
        availableVehicles?: number;
        activeOrders?: number;
        pendingOffers?: number;
        organizationName?: string;
      } = {};

      try {
        // Fetch fleet stats for context
        const [vehicleStats] = await db
          .select({
            total: sql<number>`COUNT(*)`,
            available: sql<number>`COUNT(*) FILTER (WHERE ${vehicles.status} = 'available')`
          })
          .from(vehicles)
          .where(organizationId ? eq(vehicles.organizationId, organizationId) : sql`1=1`);

        const [orderStats] = await db
          .select({
            active: sql<number>`COUNT(*) FILTER (WHERE ${orders.status} IN ('pending', 'in_transit'))`
          })
          .from(orders)
          .where(organizationId ? eq(orders.organizationId, organizationId) : sql`1=1`);

        const [offerStats] = await db
          .select({
            pending: sql<number>`COUNT(*) FILTER (WHERE ${offers.status} = 'pending')`
          })
          .from(offers);

        // Get organization name
        let orgName = "Unknown";
        if (organizationId) {
          const [org] = await db
            .select({ name: organizations.name })
            .from(organizations)
            .where(eq(organizations.id, organizationId))
            .limit(1);
          if (org) orgName = org.name;
        }

        tmsContext = {
          totalVehicles: Number(vehicleStats?.total) || 0,
          availableVehicles: Number(vehicleStats?.available) || 0,
          activeOrders: Number(orderStats?.active) || 0,
          pendingOffers: Number(offerStats?.pending) || 0,
          organizationName: orgName
        };
      } catch (statsError) {
        console.error("[AI Agent] Error fetching TMS stats:", statsError);
      }

      // Call general chat with history and context
      const geminiService = getGeminiService();
      const chatResponse = await geminiService.generalChat(message, history, tmsContext);

      return res.json({
        message: chatResponse,
        matches: [],
        isGeneralChat: true
      });
    }

  } catch (error) {
    console.error("Error in /api/agent/chat:", error);
    return res.status(500).json({
      error: "Internal server error",
      message: "An error occurred while processing the request.",
    });
  }
});

export default router;
