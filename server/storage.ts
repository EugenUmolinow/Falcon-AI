import { 
  users, orders, offers, bids, carriers, brokers, shipments, vehicles, dispatchSettings, drivers, orderLocations, orderHistory, orderDocuments, organizations, brokerMessages, driverMessages, pricingAudits, userOfferReads, favoriteBrokers, notifications, units, unitHistory, owners,
  type User, type InsertUser,
  type Order, type InsertOrder,
  type Offer, type InsertOffer,
  type Bid, type InsertBid,
  type Carrier, type InsertCarrier,
  type Broker, type InsertBroker,
  type Shipment, type InsertShipment,
  type Vehicle, type InsertVehicle,
  type DispatchSettings, type InsertDispatchSettings,
  type Driver, type InsertDriver,
  type OrderLocation, type InsertOrderLocation,
  type OrderHistory, type InsertOrderHistory,
  type OrderDocument, type InsertOrderDocument,
  type Organization, type InsertOrganization,
  type BrokerMessage, type InsertBrokerMessage,
  type DriverMessage, type InsertDriverMessage,
  type PricingAudit, type InsertPricingAudit,
  type FavoriteBroker, type InsertFavoriteBroker,
  type Notification, type InsertNotification,
  type Unit, type InsertUnit,
  type UnitHistory, type InsertUnitHistory,
  type Owner, type InsertOwner
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, or, like, sql, isNull, type SQL } from "drizzle-orm";
import type { PgColumn } from "drizzle-orm/pg-core";

// Helper function to handle nullable organizationId comparisons
function matchOrgId<T extends { organizationId: PgColumn }>(
  table: T,
  organizationId: number | null
): SQL {
  return organizationId === null
    ? sql`${table.organizationId} IS NULL`
    : eq(table.organizationId, organizationId);
}

export interface IStorage {
  // Users
  getUsers(role?: string, organizationId?: number | null): Promise<User[]>;
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: number, user: Partial<InsertUser>): Promise<User | undefined>;
  
  // Orders
  getOrders(userId?: number, organizationId?: number | null): Promise<any[]>;
  getOrder(id: number, organizationId?: number | null): Promise<Order | undefined>;
  getOrdersByDriver(driverId: number, organizationId?: number | null): Promise<Order[]>;
  createOrder(order: InsertOrder): Promise<Order>;
  updateOrder(id: number, order: Partial<InsertOrder>): Promise<Order | undefined>;
  deleteOrder(id: number): Promise<boolean>;
  
  // Offers
  getOffers(filters?: { 
    status?: string; 
    userId?: number;
    organizationId?: number | null;
    page?: number;
    limit?: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    includeArchived?: boolean;
    searchQuery?: string;
    brokerId?: number;
    pickupState?: string;
    currentUserId?: number; // For per-user read status tracking
  }): Promise<{ offers: any[]; total: number; page: number; pageSize: number; totalPages: number }>;
  markOfferAsRead(offerId: number, userId: number, organizationId: number | null): Promise<void>;
  getOffer(id: number, organizationId?: number | null): Promise<any | undefined>;
  createOffer(offer: InsertOffer): Promise<Offer>;
  updateOffer(id: number, offer: Partial<InsertOffer>): Promise<Offer | undefined>;
  deleteOffer(id: number): Promise<boolean>;
  searchOffers(searchTerm: string, organizationId?: number | null): Promise<any[]>;
  atomicSetOfferOrder(offerId: number, orderId: number): Promise<boolean>; // Atomic compare-and-set for order assignment
  archiveOldOffers(daysOld: number): Promise<number>; // Archive offers older than X days, returns count
  
  // Bids
  getBids(offerId?: number, carrierId?: number, organizationId?: number | null): Promise<Bid[]>;
  getBidsByDriverId(driverId: number, organizationId?: number | null): Promise<Bid[]>;
  getBidsWithOffersForDriver(driverId: number, organizationId?: number | null): Promise<any[]>;
  getBid(id: number, organizationId?: number | null): Promise<Bid | undefined>;
  createBid(bid: InsertBid): Promise<Bid>;
  updateBid(id: number, bid: Partial<InsertBid>): Promise<Bid | undefined>;
  deleteBid(id: number): Promise<boolean>;
  
  // Carriers
  getCarriers(userId?: number, organizationId?: number | null): Promise<Carrier[]>;
  getCarriersByOrganization(organizationId: number | null): Promise<Carrier[]>;
  getCarrier(id: number, organizationId?: number | null): Promise<Carrier | undefined>;
  createCarrier(carrier: InsertCarrier): Promise<Carrier>;
  updateCarrier(id: number, carrier: Partial<InsertCarrier>): Promise<Carrier | undefined>;
  deleteCarrier(id: number): Promise<boolean>;
  
  // Brokers
  getBroker(id: number): Promise<Broker | undefined>;
  getBrokers(filters?: { 
    search?: string; 
    page?: number; 
    limit?: number;
    organizationId?: number | null;
  }): Promise<{ brokers: Broker[]; total: number; page: number; pageSize: number; totalPages: number }>;
  getBrokerByEmail(email: string, organizationId?: number | null): Promise<Broker | undefined>;
  createBroker(broker: InsertBroker): Promise<Broker>;
  updateBroker(id: number, broker: Partial<InsertBroker>, organizationId?: number | null): Promise<Broker | undefined>;
  
  // Favorite Brokers
  getFavoriteBrokers(userId: number): Promise<any[]>;
  addFavoriteBroker(userId: number, brokerId: number): Promise<void>;
  removeFavoriteBroker(userId: number, brokerId: number): Promise<void>;
  isBrokerFavorite(userId: number, brokerId: number): Promise<boolean>;
  
  // Shipments
  getShipments(orderId?: number, carrierId?: number): Promise<Shipment[]>;
  getShipment(id: number): Promise<Shipment | undefined>;
  createShipment(shipment: InsertShipment): Promise<Shipment>;
  updateShipment(id: number, shipment: Partial<InsertShipment>): Promise<Shipment | undefined>;
  deleteShipment(id: number): Promise<boolean>;
  
  // Owners (Vehicle Proprietors)
  getOwners(organizationId: number | null): Promise<Owner[]>;
  getOwner(id: number, organizationId?: number | null): Promise<Owner | undefined>;
  getOwnerByCrm2Id(crm2ExternalId: number, organizationId: number | null): Promise<Owner | undefined>;
  createOwner(owner: InsertOwner): Promise<Owner>;
  updateOwner(id: number, owner: Partial<InsertOwner>): Promise<Owner | undefined>;
  deleteOwner(id: number): Promise<boolean>;
  
  // Vehicles
  getVehicles(carrierId?: number, status?: string, organizationId?: number | null, minimal?: boolean): Promise<Vehicle[]>;
  getVehicle(id: number, organizationId?: number | null): Promise<Vehicle | undefined>;
  createVehicle(vehicle: InsertVehicle): Promise<Vehicle>;
  updateVehicle(id: number, vehicle: Partial<InsertVehicle>): Promise<Vehicle | undefined>;
  deleteVehicle(id: number): Promise<boolean>;
  
  // Drivers
  getDrivers(filters?: { carrierId?: number; status?: string; search?: string; organizationId?: number | null }): Promise<Driver[]>;
  getDriver(id: number, organizationId?: number | null): Promise<Driver | undefined>;
  getDriverByEmail(email: string, organizationId?: number | null): Promise<Driver | undefined>;
  getDriverByToken(token: string): Promise<Driver | undefined>;
  getDriverByVehicleId(vehicleId: number, organizationId?: number | null): Promise<Driver | undefined>;
  createDriver(driver: InsertDriver): Promise<Driver>;
  updateDriver(id: number, driver: Partial<InsertDriver>): Promise<Driver | undefined>;
  deleteDriver(id: number): Promise<boolean>;
  
  // Units (Fleet Management)
  getUnits(organizationId: number | null): Promise<Unit[]>;
  getUnit(id: number, organizationId?: number | null): Promise<Unit | undefined>;
  getUnitByNumber(unitNumber: string, organizationId: number | null): Promise<Unit | undefined>;
  createUnit(unit: InsertUnit): Promise<Unit>;
  updateUnit(id: number, unit: Partial<InsertUnit>): Promise<Unit | undefined>;
  deleteUnit(id: number): Promise<boolean>;
  
  // Unit History (Audit Log)
  createUnitHistory(history: InsertUnitHistory): Promise<UnitHistory>;
  getUnitHistory(unitId: number): Promise<UnitHistory[]>;
  
  // Dispatch Settings
  getDispatchSettings(organizationId: number): Promise<DispatchSettings | undefined>;
  createDispatchSettings(settings: InsertDispatchSettings): Promise<DispatchSettings>;
  updateDispatchSettings(organizationId: number, settings: Partial<InsertDispatchSettings>): Promise<DispatchSettings | undefined>;
  
  // Order Locations (GPS History)
  createOrderLocation(location: InsertOrderLocation): Promise<OrderLocation>;
  getOrderLocations(orderId: number, organizationId?: number | null): Promise<OrderLocation[]>;
  getActiveOrderForDriver(driverId: number): Promise<Order | undefined>;
  getActiveOrdersForDriver(driverId: number, organizationId?: number | null): Promise<Order[]>;
  
  // Order History (Audit Log)
  createOrderHistory(history: InsertOrderHistory): Promise<OrderHistory>;
  getOrderHistory(orderId: number, organizationId?: number | null): Promise<OrderHistory[]>;
  
  // Pricing Audits
  createPricingAudit(audit: InsertPricingAudit): Promise<PricingAudit>;
  getPricingAudits(offerId?: number, bidId?: number): Promise<PricingAudit[]>;
  
  // Order Documents
  createOrderDocument(document: InsertOrderDocument): Promise<OrderDocument>;
  getOrderDocuments(orderId: number, organizationId?: number | null): Promise<OrderDocument[]>;
  getOrderDocument(id: number, organizationId?: number | null): Promise<OrderDocument | undefined>;
  deleteOrderDocument(id: number, organizationId?: number | null): Promise<boolean>;
  
  // Organizations
  getOrganizations(): Promise<Organization[]>;
  getOrganization(id: number): Promise<Organization | undefined>;
  createOrganization(organization: InsertOrganization): Promise<Organization>;
  updateOrganization(id: number, organization: Partial<InsertOrganization>): Promise<Organization | undefined>;
  
  // Broker Messages
  createBrokerMessage(message: InsertBrokerMessage): Promise<BrokerMessage>;
  getBrokerMessages(filters?: { orderId?: number; bidId?: number; offerId?: number; brokerId?: number; direction?: string; organizationId?: number | null; }): Promise<BrokerMessage[]>;
  getBrokerMessage(id: number): Promise<BrokerMessage | undefined>;
  linkMessageToOrder(messageId: number, orderId: number): Promise<boolean>;
  linkMessagesToOrder(bidId: number, orderId: number): Promise<number>; // Links all messages for a bid to an order, returns count
  linkDocumentsToOrder(bidId: number, orderId: number): Promise<number>; // Links all documents for a bid to an order, returns count
  
  // Notifications
  createNotification(notification: InsertNotification): Promise<Notification>;
  getNotifications(filters: { userId: number; organizationId: number | null; isRead?: boolean; limit?: number; offset?: number; }): Promise<{ notifications: Notification[]; total: number }>;
  getUnreadNotificationCount(userId: number, organizationId: number | null): Promise<number>;
  markNotificationAsRead(id: number, userId: number, organizationId: number | null): Promise<boolean>;
  markAllNotificationsAsRead(userId: number, organizationId: number | null): Promise<number>;
  deleteNotification(id: number, userId: number, organizationId: number | null): Promise<boolean>;
  
  // Driver Messages (Driver-Dispatcher communication)
  createDriverMessage(message: InsertDriverMessage): Promise<DriverMessage>;
  getDriverMessages(driverId: number, organizationId?: number | null): Promise<DriverMessage[]>;
  getDriverMessage(id: number): Promise<DriverMessage | undefined>;
  markDriverMessageAsRead(id: number): Promise<boolean>;
  getUnreadDriverMessagesCount(driverId: number, organizationId?: number | null): Promise<number>;
  getUnreadDriverMessagesForDispatcher(organizationId?: number | null): Promise<DriverMessage[]>;
}

export class DatabaseStorage implements IStorage {
  // Users
  async getUsers(role?: string, organizationId?: number | null): Promise<User[]> {
    const conditions = [];
    
    if (role) {
      conditions.push(eq(users.role, role));
    }
    
    if (organizationId !== undefined) {
      conditions.push(matchOrgId(users, organizationId));
    }
    
    if (conditions.length === 0) {
      return await db.select().from(users);
    } else if (conditions.length === 1) {
      return await db.select().from(users).where(conditions[0]);
    } else {
      return await db.select().from(users).where(and(...conditions));
    }
  }

  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  async updateUser(id: number, updateData: Partial<InsertUser>): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set({ ...updateData, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return user || undefined;
  }

  // Orders
  async getOrders(userId?: number, organizationId?: number | null): Promise<any[]> {
    const baseQuery = db
      .select({
        order: orders,
        driver: {
          firstName: drivers.firstName,
          lastName: drivers.lastName,
          phone: drivers.phone,
          email: drivers.email,
        },
        vehicle: {
          vin: vehicles.vin,
          makeModel: vehicles.makeModel,
        },
      })
      .from(orders)
      .leftJoin(drivers, eq(orders.assignedDriverId, drivers.id))
      .leftJoin(vehicles, eq(orders.assignedVehicleId, vehicles.id))
      .$dynamic();

    // Build conditions for data isolation
    const conditions = [];
    if (userId) conditions.push(eq(orders.userId, userId));
    if (organizationId !== undefined) conditions.push(matchOrgId(orders, organizationId));

    const query = conditions.length > 0
      ? baseQuery.where(and(...conditions))
      : baseQuery;

    const results = await query.orderBy(desc(orders.createdAt));
    
    // Flatten the result structure
    return results.map(row => ({
      ...row.order,
      driverFirstName: row.driver?.firstName ?? null,
      driverLastName: row.driver?.lastName ?? null,
      driverPhone: row.driver?.phone ?? null,
      driverEmail: row.driver?.email ?? null,
      vehicleVin: row.vehicle?.vin ?? null,
      vehicleMakeModel: row.vehicle?.makeModel ?? null,
    }));
  }

  async getOrder(id: number, organizationId?: number | null): Promise<any | undefined> {
    const conditions = [eq(orders.id, id)];
    if (organizationId !== undefined) conditions.push(matchOrgId(orders, organizationId));
    
    // Get order with broker data, vehicle GPS position, and driver info
    const [result] = await db
      .select({
        order: orders,
        broker: brokers,
        vehicle: {
          lat: vehicles.lat,
          lng: vehicles.lng,
        },
        driver: {
          firstName: drivers.firstName,
          lastName: drivers.lastName,
          phone: drivers.phone,
        },
      })
      .from(orders)
      .leftJoin(offers, eq(offers.orderId, orders.id))
      .leftJoin(brokers, eq(brokers.id, offers.brokerId))
      .leftJoin(vehicles, eq(vehicles.id, orders.assignedVehicleId))
      .leftJoin(drivers, eq(drivers.id, orders.assignedDriverId))
      .where(and(...conditions))
      .limit(1);
    
    if (!result) return undefined;
    
    // Calculate distance remaining and ETA if vehicle has GPS position
    let distanceLeftMiles = null;
    let eta = null;
    let currentLat = null;
    let currentLng = null;
    
    if (result.vehicle?.lat && result.vehicle?.lng && result.order.deliveryLat && result.order.deliveryLng) {
      const { calculateDistance } = await import('./utils/distance');
      currentLat = result.vehicle.lat;
      currentLng = result.vehicle.lng;
      
      // Calculate remaining distance to delivery
      distanceLeftMiles = calculateDistance(
        currentLat,
        currentLng,
        result.order.deliveryLat,
        result.order.deliveryLng
      );
      
      // Calculate ETA (assuming average speed of 50 mph)
      const averageSpeedMph = 50;
      eta = Math.round((distanceLeftMiles / averageSpeedMph) * 60); // Convert to minutes
    }
    
    // Merge order with broker data, driver info, and calculated fields
    return {
      ...result.order,
      broker: result.broker || undefined,
      assignedDriver: result.driver || undefined,
      currentLat,
      currentLng,
      distanceLeftMiles,
      eta,
    };
  }

  async getOrdersByDriver(driverId: number, organizationId?: number | null): Promise<Order[]> {
    // Get all active orders assigned to this driver
    // Exclude cancelled and completed orders
    const conditions = [
      eq(orders.assignedDriverId, driverId),
      or(
        eq(orders.status, 'new'),
        eq(orders.status, 'in_progress'),
        eq(orders.status, 'picked_up'),
        eq(orders.status, 'in_transit')
      )
    ];
    
    if (organizationId !== undefined) conditions.push(matchOrgId(orders, organizationId));
    
    const activeOrders = await db
      .select()
      .from(orders)
      .where(and(...conditions))
      .orderBy(desc(orders.createdAt));
    
    return activeOrders;
  }

  async createOrder(insertOrder: InsertOrder): Promise<Order> {
    const [order] = await db
      .insert(orders)
      .values(insertOrder)
      .returning();
    return order;
  }

  async updateOrder(id: number, updateData: Partial<InsertOrder>): Promise<Order | undefined> {
    const [order] = await db
      .update(orders)
      .set({ ...updateData, updatedAt: new Date() })
      .where(eq(orders.id, id))
      .returning();
    return order || undefined;
  }

  async deleteOrder(id: number): Promise<boolean> {
    const result = await db.delete(orders).where(eq(orders.id, id));
    return result.rowCount ? result.rowCount > 0 : false;
  }

  // Offers
  async getOffers(filters?: { 
    status?: string; 
    userId?: number;
    organizationId?: number | null;
    page?: number;
    limit?: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    includeArchived?: boolean;
    searchQuery?: string;
    brokerId?: number;
    brokerIds?: number[];
    pickupState?: string;
    pickupStates?: string[];
    deliveryStates?: string[];
    currentUserId?: number;
  }): Promise<{ offers: any[]; total: number; page: number; pageSize: number; totalPages: number }> {
    // Default pagination values
    const page = filters?.page || 1;
    const limit = filters?.limit || 50;
    const sortBy = filters?.sortBy || 'createdAt';
    const sortOrder = filters?.sortOrder || 'desc';
    const offset = (page - 1) * limit;

    // Build WHERE conditions
    const conditions = [];
    
    // Shared offer pool: All offers are shared (organizationId = null)
    // No organizationId filtering - all organizations see all offers
    
    if (filters?.status) conditions.push(eq(offers.status, filters.status));
    if (filters?.userId) conditions.push(eq(offers.userId, filters.userId));
    
    // Broker filter - support both single brokerId and multiple brokerIds
    if (filters?.brokerIds && filters.brokerIds.length > 0) {
      conditions.push(sql`${offers.brokerId} IN (${sql.join(filters.brokerIds.map(id => sql`${id}`), sql`, `)})`);
    } else if (filters?.brokerId) {
      conditions.push(eq(offers.brokerId, filters.brokerId));
    }
    
    // Pickup states filter
    if (filters?.pickupStates && filters.pickupStates.length > 0) {
      conditions.push(sql`${offers.pickupState} IN (${sql.join(filters.pickupStates.map(state => sql`${state}`), sql`, `)})`);
    } else if (filters?.pickupState) {
      conditions.push(eq(offers.pickupState, filters.pickupState));
    }
    
    // Delivery states filter
    if (filters?.deliveryStates && filters.deliveryStates.length > 0) {
      conditions.push(sql`${offers.deliveryState} IN (${sql.join(filters.deliveryStates.map(state => sql`${state}`), sql`, `)})`);
    }
    
    // Exclude archived offers by default
    if (!filters?.includeArchived) conditions.push(eq(offers.isArchived, false));
    
    // Search query - add search conditions to the main conditions array
    const hasSearchQuery = filters?.searchQuery && filters.searchQuery.trim();
    const searchTerm = hasSearchQuery ? `%${filters.searchQuery!.trim()}%` : null;
    
    // Add search condition to conditions array (requires JOIN with units)
    if (hasSearchQuery && searchTerm) {
      conditions.push(sql`(
        ${offers.pickupCity} ILIKE ${searchTerm} OR
        ${offers.deliveryCity} ILIKE ${searchTerm} OR
        ${offers.pickupState} ILIKE ${searchTerm} OR
        ${offers.deliveryState} ILIKE ${searchTerm} OR
        ${units.unitNumber} ILIKE ${searchTerm}
      )`);
    }

    // Count total records (for pagination)
    // Note: For accurate count with search, we need to JOIN with units
    let countQuery = db
      .select({ count: sql<number>`count(DISTINCT ${offers.id})::int` })
      .from(offers);
    
    // Add JOIN for count if searching (to include Unit# search)
    if (hasSearchQuery) {
      countQuery = countQuery.leftJoin(units, eq(offers.nearestUnitId, units.id)) as any;
    }
    
    // Apply ALL conditions to count query in one .where() call
    if (conditions.length === 1) {
      countQuery = countQuery.where(conditions[0]) as any;
    } else if (conditions.length > 1) {
      countQuery = countQuery.where(and(...conditions)) as any;
    }
    
    const [{ count: total }] = await countQuery;

    // Build main query with per-user read status and nearest unit
    let query = db
      .select({
        offer: offers,
        broker: brokers,
        nearestUnit: units,
        isReadByCurrentUser: filters?.currentUserId 
          ? sql<boolean>`CASE WHEN ${userOfferReads.userId} IS NOT NULL THEN true ELSE false END`
          : sql<boolean>`false`,
      })
      .from(offers)
      .leftJoin(brokers, eq(offers.brokerId, brokers.id))
      .leftJoin(units, eq(offers.nearestUnitId, units.id))
      .$dynamic();
    
    // Add LEFT JOIN for per-user read status if currentUserId provided
    if (filters?.currentUserId) {
      query = query.leftJoin(
        userOfferReads, 
        and(
          eq(userOfferReads.offerId, offers.id),
          eq(userOfferReads.userId, filters.currentUserId)
        )
      ) as any;
    }
    
    // Apply ALL conditions (including search) in one .where() call
    if (conditions.length === 1) {
      query = query.where(conditions[0]) as any;
    } else if (conditions.length > 1) {
      query = query.where(and(...conditions)) as any;
    }
    
    // Apply sorting
    const sortColumn = sortBy === 'postedAt' ? offers.postedAt : offers.createdAt;
    query = query.orderBy(sortOrder === 'asc' ? sortColumn : desc(sortColumn)) as any;
    
    // Apply pagination
    query = query.limit(limit).offset(offset) as any;
    
    const results = await query;
    
    // Calculate nearest unit dynamically for each offer based on current user's organization
    let offersData = results.map(row => ({
      ...row.offer,
      broker: row.broker,
      nearestUnit: row.nearestUnit,
      isReadByCurrentUser: row.isReadByCurrentUser,
    }));

    // If organizationId provided, calculate nearest unit for each offer
    if (filters?.organizationId !== undefined) {
      const { calculateDistance } = await import('./services/proximity-analyzer');
      
      // Get all available units for this organization with GPS coordinates
      const availableUnitsConditions = [
        eq(units.status, 'available'),
        matchOrgId(units, filters.organizationId),
        sql`${vehicles.lat} IS NOT NULL`,
        sql`${vehicles.lng} IS NOT NULL`
      ];

      const availableUnits = await db
        .select({
          id: units.id,
          unitNumber: units.unitNumber,
          lat: vehicles.lat,
          lng: vehicles.lng
        })
        .from(units)
        .leftJoin(vehicles, eq(units.currentVehicleId, vehicles.id))
        .where(and(...availableUnitsConditions));

      // If searching by Unit#, filter to specific units
      let searchedUnits = availableUnits;
      if (hasSearchQuery && searchTerm) {
        // Check if any units match the search term
        const matchingUnits = availableUnits.filter(unit => 
          unit.unitNumber.toLowerCase().includes(filters.searchQuery!.trim().toLowerCase())
        );
        if (matchingUnits.length > 0) {
          searchedUnits = matchingUnits;
        }
      }

      // Calculate nearest unit for each offer
      offersData = offersData.map(offer => {
        if (!offer.pickupLat || !offer.pickupLng || searchedUnits.length === 0) {
          return { ...offer, nearestUnit: null };
        }

        // Find nearest unit
        let nearestUnit = searchedUnits[0];
        let nearestDistance = calculateDistance(
          offer.pickupLat,
          offer.pickupLng,
          nearestUnit.lat!,
          nearestUnit.lng!
        );

        for (const unit of searchedUnits.slice(1)) {
          const distance = calculateDistance(
            offer.pickupLat,
            offer.pickupLng,
            unit.lat!,
            unit.lng!
          );
          if (distance < nearestDistance) {
            nearestDistance = distance;
            nearestUnit = unit;
          }
        }

        return {
          ...offer,
          nearestUnit: {
            id: nearestUnit.id,
            unitNumber: nearestUnit.unitNumber,
            organizationId: filters.organizationId
          },
          nearestDistance
        };
      });

      // If searching by Unit#, filter out offers where nearest unit doesn't match search
      if (hasSearchQuery && searchTerm && searchedUnits.length > 0 && searchedUnits.length < availableUnits.length) {
        const searchedUnitIds = new Set(searchedUnits.map(u => u.id));
        offersData = offersData.filter(offer => 
          offer.nearestUnit && searchedUnitIds.has(offer.nearestUnit.id)
        );
      }
    }

    return {
      offers: offersData,
      total,
      page,
      pageSize: limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async markOfferAsRead(offerId: number, userId: number, organizationId: number | null): Promise<void> {
    // Insert into user_offer_reads (composite PK makes it idempotent)
    await db
      .insert(userOfferReads)
      .values({
        offerId,
        userId,
        organizationId,
      })
      .onConflictDoNothing(); // Ignore if already marked as read
  }

  async getOffer(id: number, organizationId?: number | null): Promise<any | undefined> {
    const conditions = [eq(offers.id, id)];
    
    // Data isolation: filter by organizationId if provided
    // Offers with null organizationId (from email) are accessible to all
    if (organizationId !== undefined) {
      conditions.push(
        or(
          matchOrgId(offers, organizationId),
          sql`${offers.organizationId} IS NULL`
        )!
      );
    }
    
    const [result] = await db
      .select({
        offer: offers,
        broker: brokers,
      })
      .from(offers)
      .leftJoin(brokers, eq(offers.brokerId, brokers.id))
      .where(and(...conditions));
    
    if (!result) return undefined;
    
    return {
      ...result.offer,
      broker: result.broker,
    };
  }

  /**
   * Calculate nearest available unit to offer pickup location
   * @param pickupLat - Pickup latitude
   * @param pickupLng - Pickup longitude
   * @param organizationId - Organization ID for filtering units
   * @returns Object with nearestUnitId and nearestDistance, or null if no available units
   */
  private async calculateNearestUnit(
    pickupLat: number | null,
    pickupLng: number | null,
    organizationId: number | null
  ): Promise<{ nearestUnitId: number; nearestDistance: number } | null> {
    // Skip calculation if no pickup coordinates
    if (!pickupLat || !pickupLng) {
      return null;
    }

    // Import distance calculation function
    const { calculateDistance } = await import('./services/proximity-analyzer');

    // Get all available units with GPS coordinates from their linked vehicles
    const conditions = [
      eq(units.status, 'available'),
      matchOrgId(units, organizationId),
      sql`${vehicles.lat} IS NOT NULL`,
      sql`${vehicles.lng} IS NOT NULL`
    ];

    const availableUnits = await db
      .select({
        id: units.id,
        unitNumber: units.unitNumber,
        lat: vehicles.lat,
        lng: vehicles.lng
      })
      .from(units)
      .leftJoin(vehicles, eq(units.currentVehicleId, vehicles.id))
      .where(and(...conditions));

    if (availableUnits.length === 0) {
      return null;
    }

    // Calculate distance for each unit and find the nearest
    let nearestUnit = availableUnits[0];
    let nearestDistance = calculateDistance(
      pickupLat,
      pickupLng,
      nearestUnit.lat!,
      nearestUnit.lng!
    );

    for (const unit of availableUnits.slice(1)) {
      const distance = calculateDistance(
        pickupLat,
        pickupLng,
        unit.lat!,
        unit.lng!
      );
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearestUnit = unit;
      }
    }

    return {
      nearestUnitId: nearestUnit.id,
      nearestDistance
    };
  }

  async createOffer(insertOffer: InsertOffer): Promise<Offer> {
    // Calculate nearest unit if pickup coordinates are available
    const nearestUnit = await this.calculateNearestUnit(
      insertOffer.pickupLat,
      insertOffer.pickupLng,
      insertOffer.organizationId || null
    );

    // Add nearest unit data to offer
    const offerData = {
      ...insertOffer,
      nearestUnitId: nearestUnit?.nearestUnitId || null,
      nearestDistance: nearestUnit?.nearestDistance || null
    };

    const [offer] = await db
      .insert(offers)
      .values(offerData)
      .returning();
    return offer;
  }

  async updateOffer(id: number, updateData: Partial<InsertOffer>): Promise<Offer | undefined> {
    // Recalculate nearest unit if pickup coordinates changed
    let nearestUnitData = {};
    if (updateData.pickupLat !== undefined || updateData.pickupLng !== undefined) {
      // Get current offer to access organizationId and full coordinates
      const currentOffer = await this.getOffer(id);
      if (currentOffer) {
        const pickupLat = updateData.pickupLat ?? currentOffer.pickupLat;
        const pickupLng = updateData.pickupLng ?? currentOffer.pickupLng;
        const organizationId = updateData.organizationId ?? currentOffer.organizationId ?? null;

        const nearestUnit = await this.calculateNearestUnit(pickupLat, pickupLng, organizationId);
        nearestUnitData = {
          nearestUnitId: nearestUnit?.nearestUnitId || null,
          nearestDistance: nearestUnit?.nearestDistance || null
        };
      }
    }

    const [offer] = await db
      .update(offers)
      .set({ ...updateData, ...nearestUnitData, updatedAt: new Date() })
      .where(eq(offers.id, id))
      .returning();
    return offer || undefined;
  }

  async atomicSetOfferOrder(offerId: number, orderId: number): Promise<boolean> {
    // Atomic compare-and-set: only update if orderId is still NULL
    // This prevents concurrent confirmations from both creating orders
    // The first request to succeed "wins", others must use the existing order
    const result = await db
      .update(offers)
      .set({ 
        orderId: orderId,
        status: 'awarded', 
        updatedAt: new Date() 
      })
      .where(and(
        eq(offers.id, offerId),
        sql`${offers.orderId} IS NULL`
      ))
      .returning();
    
    // Return true if update was successful (affected > 0 rows)
    return result.length > 0;
  }

  async archiveOldOffers(daysOld: number): Promise<number> {
    // Archive offers older than X days based on status
    // - awarded: archive after 30 days
    // - rejected/cancelled: archive after 60 days
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysOld);

    const result = await db
      .update(offers)
      .set({ 
        isArchived: true,
        updatedAt: new Date() 
      })
      .where(and(
        eq(offers.isArchived, false),
        sql`${offers.createdAt} < ${cutoffDate}`
      ))
      .returning();
    
    return result.length;
  }

  async deleteOffer(id: number): Promise<boolean> {
    const result = await db.delete(offers).where(eq(offers.id, id));
    return result.rowCount ? result.rowCount > 0 : false;
  }

  async searchOffers(searchTerm: string, organizationId?: number | null): Promise<any[]> {
    const conditions = [
      or(
        like(offers.pickupAddress, `%${searchTerm}%`),
        like(offers.deliveryAddress, `%${searchTerm}%`),
        like(offers.cargoDescription, `%${searchTerm}%`)
      )
    ];
    
    if (organizationId !== undefined) {
      conditions.push(matchOrgId(offers, organizationId));
    }
    
    const results = await db
      .select({
        offer: offers,
        broker: brokers,
      })
      .from(offers)
      .leftJoin(brokers, eq(offers.brokerId, brokers.id))
      .where(and(...conditions))
      .orderBy(desc(offers.createdAt));
    
    return results.map(row => ({
      ...row.offer,
      broker: row.broker,
    }));
  }

  // Bids
  async getBids(
    offerId?: number, 
    carrierId?: number, 
    organizationId?: number | null,
    page?: number,
    limit?: number,
    userId?: number
  ): Promise<{ bids: Bid[]; total: number; page: number; pageSize: number; totalPages: number } | Bid[]> {
    const conditions = [];
    
    if (offerId) conditions.push(eq(bids.offerId, offerId));
    if (carrierId) conditions.push(eq(bids.carrierId, carrierId));
    if (organizationId !== undefined) conditions.push(matchOrgId(bids, organizationId));
    if (userId !== undefined) conditions.push(eq(bids.userId, userId));
    
    // If pagination requested, return paginated results
    if (page !== undefined && limit !== undefined) {
      const pageNum = page || 1;
      const pageSize = limit || 50;
      const offset = (pageNum - 1) * pageSize;
      
      // Count total records
      let countQuery = db.select({ count: sql<number>`count(*)::int` }).from(bids);
      if (conditions.length === 1) {
        countQuery = countQuery.where(conditions[0]) as any;
      } else if (conditions.length > 1) {
        countQuery = countQuery.where(and(...conditions)) as any;
      }
      const [{ count: total }] = await countQuery;
      
      // Get paginated data with offer, vehicle, driver, and unit details
      let query = db
        .select({
          bid: bids,
          offer: offers,
          vehicle: {
            id: vehicles.id,
            vin: vehicles.vin,
            vehicleType: vehicles.vehicleType,
            makeModel: vehicles.makeModel,
            currentUnitId: vehicles.currentUnitId,
          },
          driver: {
            id: drivers.id,
            firstName: drivers.firstName,
            lastName: drivers.lastName,
            email: drivers.email,
          },
          unit: {
            id: units.id,
            unitNumber: units.unitNumber,
          },
        })
        .from(bids)
        .leftJoin(offers, eq(bids.offerId, offers.id))
        .leftJoin(vehicles, eq(bids.assignedVehicleId, vehicles.id))
        .leftJoin(drivers, eq(bids.assignedDriverId, drivers.id))
        .leftJoin(units, eq(vehicles.currentUnitId, units.id));
        
      if (conditions.length === 1) {
        query = query.where(conditions[0]) as any;
      } else if (conditions.length > 1) {
        query = query.where(and(...conditions)) as any;
      }
      
      const results = await query.orderBy(desc(bids.createdAt)).limit(pageSize).offset(offset);
      
      const bidsWithOffers = results.map(row => ({
        ...row.bid,
        offer: row.offer || null,
        assignedVehicle: row.vehicle?.id ? {
          id: row.vehicle.id,
          vehicleNumber: row.vehicle.vin || '',
          vehicleType: row.vehicle.vehicleType || '',
          makeModel: row.vehicle.makeModel || '',
        } : null,
        assignedDriver: row.driver?.id ? {
          id: row.driver.id,
          firstName: row.driver.firstName || '',
          lastName: row.driver.lastName || '',
          email: row.driver.email || '',
        } : null,
        unit: row.unit?.id ? {
          id: row.unit.id,
          unitNumber: row.unit.unitNumber || '',
        } : null,
      }));
      
      return {
        bids: bidsWithOffers,
        total,
        page: pageNum,
        pageSize,
        totalPages: Math.ceil(total / pageSize)
      };
    }
    
    // Non-paginated query (backward compatibility) - with offer, vehicle, driver, and unit details
    let query = db
      .select({
        bid: bids,
        offer: offers,
        vehicle: {
          id: vehicles.id,
          vin: vehicles.vin,
          vehicleType: vehicles.vehicleType,
          makeModel: vehicles.makeModel,
          currentUnitId: vehicles.currentUnitId,
        },
        driver: {
          id: drivers.id,
          firstName: drivers.firstName,
          lastName: drivers.lastName,
          email: drivers.email,
        },
        unit: {
          id: units.id,
          unitNumber: units.unitNumber,
        },
      })
      .from(bids)
      .leftJoin(offers, eq(bids.offerId, offers.id))
      .leftJoin(vehicles, eq(bids.assignedVehicleId, vehicles.id))
      .leftJoin(drivers, eq(bids.assignedDriverId, drivers.id))
      .leftJoin(units, eq(vehicles.currentUnitId, units.id));
    
    if (conditions.length === 1) {
      query = query.where(conditions[0]) as any;
    } else if (conditions.length > 1) {
      query = query.where(and(...conditions)) as any;
    }
    
    const results = await query.orderBy(desc(bids.createdAt));
    
    return results.map(row => ({
      ...row.bid,
      offer: row.offer || null,
      assignedVehicle: row.vehicle?.id ? {
        id: row.vehicle.id,
        vehicleNumber: row.vehicle.vin || '',
        vehicleType: row.vehicle.vehicleType || '',
        makeModel: row.vehicle.makeModel || '',
      } : null,
      assignedDriver: row.driver?.id ? {
        id: row.driver.id,
        firstName: row.driver.firstName || '',
        lastName: row.driver.lastName || '',
        email: row.driver.email || '',
      } : null,
      unit: row.unit?.id ? {
        id: row.unit.id,
        unitNumber: row.unit.unitNumber || '',
      } : null,
    }));
  }

  async getBidsByDriverId(driverId: number, organizationId?: number | null): Promise<Bid[]> {
    const conditions = [eq(bids.assignedDriverId, driverId)];
    
    if (organizationId !== undefined) conditions.push(matchOrgId(bids, organizationId));
    
    return await db
      .select()
      .from(bids)
      .where(and(...conditions))
      .orderBy(desc(bids.createdAt));
  }

  // Get bids with full offer details for a driver (Mobile Driver API)
  // driverId parameter is drivers.id - bids.assignedDriverId now references drivers table directly
  async getBidsWithOffersForDriver(driverId: number, organizationId?: number | null): Promise<any[]> {
    const conditions = [eq(bids.assignedDriverId, driverId)];
    
    if (organizationId !== undefined) conditions.push(matchOrgId(bids, organizationId));
    
    const results = await db
      .select({
        bid: bids,
        offer: offers,
      })
      .from(bids)
      .leftJoin(offers, eq(bids.offerId, offers.id))
      .where(and(...conditions))
      .orderBy(desc(bids.createdAt));
    
    return results.map(row => ({
      ...row.bid,
      offer: row.offer || null,
    }));
  }

  async getBid(id: number, organizationId?: number | null): Promise<any | undefined> {
    const conditions = [eq(bids.id, id)];
    
    if (organizationId !== undefined) conditions.push(matchOrgId(bids, organizationId));
    
    // Get bid with offer, broker, vehicle GPS data, and driver info
    const [result] = await db
      .select({
        bid: bids,
        offer: offers,
        broker: brokers,
        vehicle: {
          vin: vehicles.vin,
          makeModel: vehicles.makeModel,
          lat: vehicles.lat,
          lng: vehicles.lng,
        },
        driver: {
          firstName: drivers.firstName,
          lastName: drivers.lastName,
          phone: drivers.phone,
        },
      })
      .from(bids)
      .leftJoin(offers, eq(offers.id, bids.offerId))
      .leftJoin(brokers, eq(brokers.id, offers.brokerId))
      .leftJoin(vehicles, eq(vehicles.id, bids.assignedVehicleId))
      .leftJoin(drivers, eq(drivers.id, bids.assignedDriverId))
      .where(and(...conditions))
      .limit(1);
    
    if (!result) return undefined;
    
    // Merge bid with offer, broker, vehicle, and driver data
    return {
      ...result.bid,
      offer: result.offer || null,
      broker: result.broker || undefined,
      assignedVehicle: result.vehicle || undefined,
      assignedDriver: result.driver || undefined,
    };
  }

  async createBid(insertBid: InsertBid): Promise<Bid> {
    const [bid] = await db
      .insert(bids)
      .values(insertBid)
      .returning();
    return bid;
  }

  async updateBid(id: number, updateData: Partial<InsertBid>): Promise<Bid | undefined> {
    const [bid] = await db
      .update(bids)
      .set({ ...updateData, updatedAt: new Date() })
      .where(eq(bids.id, id))
      .returning();
    return bid || undefined;
  }

  async deleteBid(id: number): Promise<boolean> {
    const result = await db.delete(bids).where(eq(bids.id, id));
    return result.rowCount ? result.rowCount > 0 : false;
  }

  // Carriers
  async getCarriers(userId?: number, organizationId?: number | null): Promise<Carrier[]> {
    const conditions = [];
    
    if (userId) conditions.push(eq(carriers.userId, userId));
    if (organizationId !== undefined) conditions.push(matchOrgId(carriers, organizationId));
    
    if (conditions.length === 0) {
      return await db.select().from(carriers).orderBy(desc(carriers.createdAt));
    } else if (conditions.length === 1) {
      return await db.select().from(carriers).where(conditions[0]).orderBy(desc(carriers.createdAt));
    } else {
      return await db.select().from(carriers).where(and(...conditions)).orderBy(desc(carriers.createdAt));
    }
  }

  async getCarriersByOrganization(organizationId: number | null): Promise<Carrier[]> {
    return await db
      .select()
      .from(carriers)
      .where(matchOrgId(carriers, organizationId))
      .orderBy(desc(carriers.createdAt));
  }

  async getCarrier(id: number, organizationId?: number | null): Promise<Carrier | undefined> {
    const conditions = [eq(carriers.id, id)];
    
    if (organizationId !== undefined) conditions.push(matchOrgId(carriers, organizationId));
    
    const [carrier] = await db.select().from(carriers).where(and(...conditions));
    return carrier || undefined;
  }

  async createCarrier(insertCarrier: InsertCarrier): Promise<Carrier> {
    const [carrier] = await db
      .insert(carriers)
      .values(insertCarrier)
      .returning();
    return carrier;
  }

  async updateCarrier(id: number, updateData: Partial<InsertCarrier>): Promise<Carrier | undefined> {
    const [carrier] = await db
      .update(carriers)
      .set({ ...updateData, updatedAt: new Date() })
      .where(eq(carriers.id, id))
      .returning();
    return carrier || undefined;
  }

  async deleteCarrier(id: number): Promise<boolean> {
    const result = await db.delete(carriers).where(eq(carriers.id, id));
    return result.rowCount ? result.rowCount > 0 : false;
  }

  // Brokers
  async getBroker(id: number): Promise<Broker | undefined> {
    const [broker] = await db.select().from(brokers).where(eq(brokers.id, id));
    return broker || undefined;
  }

  async getBrokers(filters?: { 
    search?: string; 
    page?: number; 
    limit?: number;
    organizationId?: number | null;
  }): Promise<{ brokers: Broker[]; total: number; page: number; pageSize: number; totalPages: number }> {
    const page = filters?.page || 1;
    const limit = filters?.limit || 50;
    const offset = (page - 1) * limit;

    // Build where conditions
    const conditions: SQL[] = [];
    
    if (filters?.search) {
      conditions.push(
        or(
          like(brokers.name, `%${filters.search}%`),
          like(brokers.email, `%${filters.search}%`),
          like(brokers.company, `%${filters.search}%`)
        )!
      );
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    // Get total count
    const [{ count }] = await db
      .select({ count: sql<number>`count(*)` })
      .from(brokers)
      .where(whereClause);

    // Get paginated results
    const results = await db
      .select()
      .from(brokers)
      .where(whereClause)
      .orderBy(desc(brokers.createdAt))
      .limit(limit)
      .offset(offset);

    return {
      brokers: results,
      total: Number(count),
      page,
      pageSize: limit,
      totalPages: Math.ceil(Number(count) / limit),
    };
  }

  async getBrokerByEmail(email: string, organizationId?: number | null): Promise<Broker | undefined> {
    // Shared broker pool: search across all organizations
    const [broker] = await db.select().from(brokers).where(eq(brokers.email, email));
    return broker || undefined;
  }

  async createBroker(insertBroker: InsertBroker): Promise<Broker> {
    const [broker] = await db
      .insert(brokers)
      .values(insertBroker)
      .returning();
    return broker;
  }

  async updateBroker(id: number, updateData: Partial<InsertBroker>, organizationId?: number | null): Promise<Broker | undefined> {
    // Build WHERE clause with organizationId check for multi-tenant isolation
    const whereConditions = [eq(brokers.id, id)];
    if (organizationId !== undefined) {
      whereConditions.push(matchOrgId(brokers, organizationId));
    }
    
    const [broker] = await db
      .update(brokers)
      .set({ ...updateData, updatedAt: new Date() })
      .where(and(...whereConditions))
      .returning();
    return broker || undefined;
  }

  // Favorite Brokers
  async getFavoriteBrokers(userId: number): Promise<any[]> {
    const results = await db
      .select({
        id: brokers.id,
        organizationId: brokers.organizationId,
        name: brokers.name,
        email: brokers.email,
        replyToEmail: brokers.replyToEmail,
        phone: brokers.phone,
        company: brokers.company,
        notes: brokers.notes,
        createdAt: brokers.createdAt,
        updatedAt: brokers.updatedAt,
      })
      .from(favoriteBrokers)
      .innerJoin(brokers, eq(favoriteBrokers.brokerId, brokers.id))
      .where(eq(favoriteBrokers.userId, userId))
      .orderBy(desc(favoriteBrokers.createdAt));
    
    return results;
  }

  async addFavoriteBroker(userId: number, brokerId: number): Promise<void> {
    await db
      .insert(favoriteBrokers)
      .values({ userId, brokerId })
      .onConflictDoNothing();
  }

  async removeFavoriteBroker(userId: number, brokerId: number): Promise<void> {
    await db
      .delete(favoriteBrokers)
      .where(
        and(
          eq(favoriteBrokers.userId, userId),
          eq(favoriteBrokers.brokerId, brokerId)
        )
      );
  }

  async isBrokerFavorite(userId: number, brokerId: number): Promise<boolean> {
    const [result] = await db
      .select()
      .from(favoriteBrokers)
      .where(
        and(
          eq(favoriteBrokers.userId, userId),
          eq(favoriteBrokers.brokerId, brokerId)
        )
      );
    
    return !!result;
  }

  // Shipments
  async getShipments(orderId?: number, carrierId?: number): Promise<Shipment[]> {
    let query = db.select().from(shipments);
    
    if (orderId || carrierId) {
      const conditions = [];
      if (orderId) conditions.push(eq(shipments.orderId, orderId));
      if (carrierId) conditions.push(eq(shipments.carrierId, carrierId));
      
      if (conditions.length === 1) {
        query = query.where(conditions[0]) as any;
      } else if (conditions.length > 1) {
        query = query.where(and(...conditions)) as any;
      }
    }
    
    return await query.orderBy(desc(shipments.createdAt));
  }

  async getShipment(id: number): Promise<Shipment | undefined> {
    const [shipment] = await db.select().from(shipments).where(eq(shipments.id, id));
    return shipment || undefined;
  }

  async createShipment(insertShipment: InsertShipment): Promise<Shipment> {
    const [shipment] = await db
      .insert(shipments)
      .values(insertShipment)
      .returning();
    return shipment;
  }

  async updateShipment(id: number, updateData: Partial<InsertShipment>): Promise<Shipment | undefined> {
    const [shipment] = await db
      .update(shipments)
      .set({ ...updateData, updatedAt: new Date() })
      .where(eq(shipments.id, id))
      .returning();
    return shipment || undefined;
  }

  async deleteShipment(id: number): Promise<boolean> {
    const result = await db.delete(shipments).where(eq(shipments.id, id));
    return result.rowCount ? result.rowCount > 0 : false;
  }

  // Owners (Vehicle Proprietors)
  async getOwners(organizationId: number | null): Promise<Owner[]> {
    const result = await db
      .select()
      .from(owners)
      .where(matchOrgId(owners, organizationId))
      .orderBy(desc(owners.createdAt));
    return result;
  }

  async getOwner(id: number, organizationId?: number | null): Promise<Owner | undefined> {
    const conditions = [eq(owners.id, id)];
    if (organizationId !== undefined) {
      conditions.push(matchOrgId(owners, organizationId));
    }
    const [owner] = await db
      .select()
      .from(owners)
      .where(conditions.length === 1 ? conditions[0] : and(...conditions));
    return owner || undefined;
  }

  async getOwnerByCrm2Id(crm2ExternalId: number, organizationId: number | null): Promise<Owner | undefined> {
    const [owner] = await db
      .select()
      .from(owners)
      .where(and(
        eq(owners.crm2ExternalId, crm2ExternalId),
        matchOrgId(owners, organizationId)
      ));
    return owner || undefined;
  }

  async createOwner(insertOwner: InsertOwner): Promise<Owner> {
    const [owner] = await db
      .insert(owners)
      .values(insertOwner)
      .returning();
    return owner;
  }

  async updateOwner(id: number, updateData: Partial<InsertOwner>): Promise<Owner | undefined> {
    const [owner] = await db
      .update(owners)
      .set({ ...updateData, updatedAt: new Date() })
      .where(eq(owners.id, id))
      .returning();
    return owner || undefined;
  }

  async deleteOwner(id: number): Promise<boolean> {
    const result = await db.delete(owners).where(eq(owners.id, id));
    return result.rowCount ? result.rowCount > 0 : false;
  }

  // Vehicles
  async getVehicles(carrierId?: number, status?: string, organizationId?: number | null, minimal?: boolean): Promise<Vehicle[]> {
    const conditions = [];
    // Always filter out soft-deleted vehicles
    conditions.push(eq(vehicles.isDeleted, false));
    
    if (carrierId) conditions.push(eq(vehicles.carrierId, carrierId));
    if (status) conditions.push(eq(vehicles.status, status));
    if (organizationId !== undefined) conditions.push(matchOrgId(vehicles, organizationId));

    // MINIMAL MODE - Skip joins for faster loading (only GPS coordinates + basic info)
    if (minimal) {
      const result = await db
        .select()
        .from(vehicles)
        .where(conditions.length === 1 ? conditions[0] : and(...conditions))
        .orderBy(desc(vehicles.lastUpdate));
      
      return result;
    }

    // FULL MODE - LEFT JOIN with drivers to get assigned driver info and units to get Unit# + notes
    const result = await db
      .select({
        vehicle: vehicles,
        driver: {
          id: drivers.id,
          firstName: drivers.firstName,
          lastName: drivers.lastName,
        },
        unitId: units.id,
        unitNumber: units.unitNumber,
        unitNotes: units.notes,
      })
      .from(vehicles)
      .leftJoin(drivers, eq(vehicles.id, drivers.currentVehicleId))
      .leftJoin(units, eq(vehicles.currentUnitId, units.id))
      .where(conditions.length === 1 ? conditions[0] : and(...conditions))
      .orderBy(desc(vehicles.lastUpdate));

    // Map result to include driver info, unitNumber, unitId, unitNotes in vehicle object
    return result.map(row => ({
      ...row.vehicle,
      driver: row.driver?.id ? row.driver : null,
      unitId: row.unitId || undefined,
      unitNumber: row.unitNumber || undefined,
      unitNotes: row.unitNotes || undefined,
    })) as any;
  }

  async getVehicle(id: number, organizationId?: number | null): Promise<Vehicle | undefined> {
    const conditions = [
      eq(vehicles.id, id),
      eq(vehicles.isDeleted, false)
    ];
    
    if (organizationId !== undefined) conditions.push(matchOrgId(vehicles, organizationId));
    
    const [vehicle] = await db.select().from(vehicles).where(and(...conditions));
    return vehicle || undefined;
  }

  async createVehicle(insertVehicle: InsertVehicle): Promise<Vehicle> {
    const [vehicle] = await db
      .insert(vehicles)
      .values(insertVehicle)
      .returning();
    return vehicle;
  }

  async updateVehicle(id: number, updateData: Partial<InsertVehicle>): Promise<Vehicle | undefined> {
    console.log(`🚨 [STORAGE] updateVehicle called for vehicle ID ${id}`);
    console.log(`🚨 [STORAGE] Update data:`, JSON.stringify(updateData));
    console.log(`🚨 [STORAGE] Stack trace:`, new Error().stack?.split('\n').slice(1, 4).join('\n'));
    
    const [vehicle] = await db
      .update(vehicles)
      .set({ ...updateData, updatedAt: new Date() })
      .where(eq(vehicles.id, id))
      .returning();
    
    console.log(`🚨 [STORAGE] Vehicle updated: ${vehicle ? `VIN ${vehicle.vin}` : 'NOT FOUND'}`);
    return vehicle || undefined;
  }

  async deleteVehicle(id: number): Promise<boolean> {
    // Soft delete: mark as deleted instead of physical deletion
    const result = await db
      .update(vehicles)
      .set({ isDeleted: true, updatedAt: new Date() })
      .where(eq(vehicles.id, id));
    return result.rowCount ? result.rowCount > 0 : false;
  }

  // Drivers
  async getDrivers(filters?: { carrierId?: number; status?: string; search?: string; organizationId?: number | null; assignedDispatcherId?: number }): Promise<Driver[]> {
    const conditions = [];
    
    // Always filter out soft-deleted drivers
    conditions.push(eq(drivers.isDeleted, false));
    
    if (filters?.carrierId) {
      conditions.push(eq(drivers.carrierId, filters.carrierId));
    }
    
    if (filters?.status) {
      conditions.push(eq(drivers.status, filters.status));
    }
    
    if (filters?.organizationId !== undefined) {
      conditions.push(matchOrgId(drivers, filters.organizationId));
    }
    
    if (filters?.assignedDispatcherId !== undefined) {
      conditions.push(eq(drivers.assignedDispatcherId, filters.assignedDispatcherId));
    }
    
    if (filters?.search) {
      // Search by first name, last name, email, or phone
      const searchTerm = `%${filters.search.toLowerCase()}%`;
      conditions.push(
        or(
          sql`LOWER(${drivers.firstName}) LIKE ${searchTerm}`,
          sql`LOWER(${drivers.lastName}) LIKE ${searchTerm}`,
          sql`LOWER(${drivers.email}) LIKE ${searchTerm}`,
          sql`${drivers.phone} LIKE ${searchTerm}`
        )
      );
    }
    
    if (conditions.length === 1) {
      return await db.select().from(drivers).where(conditions[0]).orderBy(desc(drivers.createdAt));
    } else {
      return await db.select().from(drivers).where(and(...conditions)).orderBy(desc(drivers.createdAt));
    }
  }

  async getDriver(id: number, organizationId?: number | null): Promise<Driver | undefined> {
    const conditions = [
      eq(drivers.id, id),
      eq(drivers.isDeleted, false)
    ];
    
    if (organizationId !== undefined) conditions.push(matchOrgId(drivers, organizationId));
    
    const [driver] = await db.select().from(drivers).where(and(...conditions));
    return driver || undefined;
  }

  async getDriverByEmail(email: string, organizationId?: number | null): Promise<Driver | undefined> {
    const conditions = [
      eq(drivers.email, email),
      eq(drivers.isDeleted, false)
    ];
    
    if (organizationId !== undefined) conditions.push(matchOrgId(drivers, organizationId));
    
    const [driver] = await db.select().from(drivers).where(and(...conditions));
    return driver || undefined;
  }

  async getDriverByToken(token: string): Promise<Driver | undefined> {
    const [driver] = await db.select().from(drivers).where(
      and(
        eq(drivers.authToken, token),
        eq(drivers.isDeleted, false)
      )
    );
    return driver || undefined;
  }

  async getDriverByVehicleId(vehicleId: number, organizationId?: number | null): Promise<Driver | undefined> {
    const conditions = [
      eq(drivers.currentVehicleId, vehicleId),
      eq(drivers.isDeleted, false)
    ];
    
    if (organizationId !== undefined) conditions.push(matchOrgId(drivers, organizationId));
    
    const [driver] = await db.select().from(drivers).where(and(...conditions));
    return driver || undefined;
  }

  async createDriver(insertDriver: InsertDriver): Promise<Driver> {
    const [driver] = await db
      .insert(drivers)
      .values(insertDriver)
      .returning();
    return driver;
  }

  async updateDriver(id: number, updateData: Partial<InsertDriver>): Promise<Driver | undefined> {
    const [driver] = await db
      .update(drivers)
      .set({ ...updateData, updatedAt: new Date() })
      .where(eq(drivers.id, id))
      .returning();
    return driver || undefined;
  }

  async deleteDriver(id: number): Promise<boolean> {
    // Soft delete: mark as deleted instead of physical deletion
    const result = await db
      .update(drivers)
      .set({ isDeleted: true, updatedAt: new Date() })
      .where(eq(drivers.id, id));
    return result.rowCount ? result.rowCount > 0 : false;
  }

  // Units (Fleet Management)
  async getUnits(organizationId: number | null): Promise<Unit[]> {
    const conditions = organizationId !== null 
      ? [eq(units.organizationId, organizationId)]
      : [];
    
    return await db.select().from(units).where(and(...conditions));
  }

  async getUnit(id: number, organizationId?: number | null): Promise<Unit | undefined> {
    const conditions = [eq(units.id, id)];
    if (organizationId !== undefined) conditions.push(matchOrgId(units, organizationId));
    
    const [unit] = await db.select().from(units).where(and(...conditions));
    return unit || undefined;
  }

  async getUnitByNumber(unitNumber: string, organizationId: number | null): Promise<Unit | undefined> {
    const conditions = [
      eq(units.unitNumber, unitNumber),
      matchOrgId(units, organizationId)
    ];
    
    const [unit] = await db.select().from(units).where(and(...conditions));
    return unit || undefined;
  }

  async createUnit(insertUnit: InsertUnit): Promise<Unit> {
    const [unit] = await db
      .insert(units)
      .values(insertUnit)
      .returning();
    return unit;
  }

  async updateUnit(id: number, updateData: Partial<InsertUnit>): Promise<Unit | undefined> {
    const [unit] = await db
      .update(units)
      .set({ ...updateData, updatedAt: new Date() })
      .where(eq(units.id, id))
      .returning();
    return unit || undefined;
  }

  async deleteUnit(id: number): Promise<boolean> {
    const result = await db.delete(units).where(eq(units.id, id));
    return result.rowCount ? result.rowCount > 0 : false;
  }

  // Unit History (Audit Log)
  async createUnitHistory(insertHistory: InsertUnitHistory): Promise<UnitHistory> {
    const [history] = await db
      .insert(unitHistory)
      .values(insertHistory)
      .returning();
    return history;
  }

  async getUnitHistory(unitId: number): Promise<UnitHistory[]> {
    return await db
      .select()
      .from(unitHistory)
      .where(eq(unitHistory.unitId, unitId))
      .orderBy(desc(unitHistory.createdAt));
  }

  // Dispatch Settings
  async getDispatchSettings(organizationId: number): Promise<DispatchSettings | undefined> {
    const [settings] = await db.select().from(dispatchSettings).where(eq(dispatchSettings.organizationId, organizationId));
    return settings || undefined;
  }

  async createDispatchSettings(insertSettings: InsertDispatchSettings): Promise<DispatchSettings> {
    const [settings] = await db
      .insert(dispatchSettings)
      .values(insertSettings)
      .returning();
    return settings;
  }

  async updateDispatchSettings(organizationId: number, updateData: Partial<InsertDispatchSettings>): Promise<DispatchSettings | undefined> {
    const [settings] = await db
      .update(dispatchSettings)
      .set({ ...updateData, updatedAt: new Date() })
      .where(eq(dispatchSettings.organizationId, organizationId))
      .returning();
    return settings || undefined;
  }

  // Order Locations (GPS History)
  async createOrderLocation(insertLocation: InsertOrderLocation): Promise<OrderLocation> {
    const [location] = await db
      .insert(orderLocations)
      .values(insertLocation)
      .returning();
    return location;
  }

  async getOrderLocations(orderId: number, organizationId?: number | null): Promise<OrderLocation[]> {
    // Validate that order belongs to organization
    if (organizationId !== undefined) {
      const order = await this.getOrder(orderId, organizationId);
      if (!order) {
        return []; // Order not found or doesn't belong to organization
      }
    }
    
    return await db
      .select()
      .from(orderLocations)
      .where(eq(orderLocations.orderId, orderId))
      .orderBy(desc(orderLocations.createdAt));
  }

  async getActiveOrderForDriver(driverId: number): Promise<Order | undefined> {
    const [order] = await db
      .select()
      .from(orders)
      .where(
        and(
          eq(orders.assignedDriverId, driverId),
          or(
            eq(orders.status, 'new'),
            eq(orders.status, 'in_progress'),
            eq(orders.status, 'picked_up'),
            eq(orders.status, 'in_transit')
          )
        )
      )
      .limit(1);
    return order || undefined;
  }

  async getActiveOrdersForDriver(driverId: number, organizationId?: number | null): Promise<Order[]> {
    const conditions = [
      eq(orders.assignedDriverId, driverId),
      or(
        eq(orders.status, 'new'),
        eq(orders.status, 'in_progress'),
        eq(orders.status, 'picked_up'),
        eq(orders.status, 'in_transit')
      )
    ];
    
    if (organizationId !== undefined) conditions.push(matchOrgId(orders, organizationId));
    
    const activeOrders = await db
      .select()
      .from(orders)
      .where(and(...conditions))
      .orderBy(desc(orders.createdAt));
    return activeOrders;
  }

  // Order History (Audit Log)
  async createOrderHistory(insertHistory: InsertOrderHistory): Promise<OrderHistory> {
    const [history] = await db
      .insert(orderHistory)
      .values(insertHistory)
      .returning();
    return history;
  }

  async getOrderHistory(orderId: number, organizationId?: number | null): Promise<OrderHistory[]> {
    // Validate that order belongs to organization
    if (organizationId !== undefined) {
      const order = await this.getOrder(orderId, organizationId);
      if (!order) {
        return []; // Order not found or doesn't belong to organization
      }
    }
    
    return await db
      .select({
        history: orderHistory,
        user: {
          id: users.id,
          username: users.username,
          email: users.email,
        }
      })
      .from(orderHistory)
      .leftJoin(users, eq(orderHistory.userId, users.id))
      .where(eq(orderHistory.orderId, orderId))
      .orderBy(desc(orderHistory.createdAt)) as any;
  }

  // Pricing Audits
  async createPricingAudit(insertAudit: InsertPricingAudit): Promise<PricingAudit> {
    const [audit] = await db
      .insert(pricingAudits)
      .values(insertAudit)
      .returning();
    return audit;
  }

  async getPricingAudits(offerId?: number, bidId?: number): Promise<PricingAudit[]> {
    const conditions = [];
    
    if (offerId !== undefined) {
      conditions.push(eq(pricingAudits.offerId, offerId));
    }
    
    if (bidId !== undefined) {
      conditions.push(eq(pricingAudits.bidId, bidId));
    }
    
    if (conditions.length === 0) {
      // If no filters, return recent audits
      return await db
        .select()
        .from(pricingAudits)
        .orderBy(desc(pricingAudits.createdAt))
        .limit(100);
    }
    
    return await db
      .select()
      .from(pricingAudits)
      .where(and(...conditions))
      .orderBy(desc(pricingAudits.createdAt));
  }

  // Order Documents
  async createOrderDocument(insertDocument: InsertOrderDocument): Promise<OrderDocument> {
    const [document] = await db
      .insert(orderDocuments)
      .values(insertDocument)
      .returning();
    return document;
  }

  async getOrderDocuments(orderId: number, organizationId?: number | null): Promise<OrderDocument[]> {
    // Validate that order belongs to organization
    if (organizationId !== undefined) {
      const order = await this.getOrder(orderId, organizationId);
      if (!order) {
        return []; // Order not found or doesn't belong to organization
      }
    }
    
    return await db
      .select()
      .from(orderDocuments)
      .where(eq(orderDocuments.orderId, orderId))
      .orderBy(desc(orderDocuments.createdAt));
  }

  async getOrderDocument(id: number, organizationId?: number | null): Promise<OrderDocument | undefined> {
    const [document] = await db
      .select()
      .from(orderDocuments)
      .where(eq(orderDocuments.id, id))
      .limit(1);
    
    // Validate that order belongs to organization
    if (document && document.orderId && organizationId !== undefined) {
      const order = await this.getOrder(document.orderId, organizationId);
      if (!order) {
        return undefined; // Order doesn't belong to organization
      }
    }
    
    return document || undefined;
  }

  async deleteOrderDocument(id: number, organizationId?: number | null): Promise<boolean> {
    // Validate that document belongs to organization before deleting
    if (organizationId !== undefined) {
      const document = await this.getOrderDocument(id, organizationId);
      if (!document) {
        return false; // Document not found or doesn't belong to organization
      }
    }
    
    const result = await db
      .delete(orderDocuments)
      .where(eq(orderDocuments.id, id))
      .returning();
    return result.length > 0;
  }

  // Organizations
  async getOrganizations(): Promise<Organization[]> {
    return await db
      .select()
      .from(organizations)
      .orderBy(organizations.name);
  }

  async getOrganization(id: number): Promise<Organization | undefined> {
    const [organization] = await db
      .select()
      .from(organizations)
      .where(eq(organizations.id, id))
      .limit(1);
    return organization || undefined;
  }

  async createOrganization(insertOrganization: InsertOrganization): Promise<Organization> {
    const [organization] = await db
      .insert(organizations)
      .values(insertOrganization)
      .returning();
    return organization;
  }

  async updateOrganization(id: number, updateData: Partial<InsertOrganization>): Promise<Organization | undefined> {
    const [organization] = await db
      .update(organizations)
      .set({ ...updateData, updatedAt: new Date() })
      .where(eq(organizations.id, id))
      .returning();
    return organization || undefined;
  }

  // Broker Messages
  async createBrokerMessage(insertMessage: InsertBrokerMessage): Promise<BrokerMessage> {
    const [message] = await db
      .insert(brokerMessages)
      .values(insertMessage)
      .returning();
    return message;
  }

  async getBrokerMessages(filters?: { 
    orderId?: number; 
    bidId?: number; 
    offerId?: number; 
    brokerId?: number; 
    direction?: string;
    organizationId?: number | null;
  }): Promise<BrokerMessage[]> {
    let query = db.select().from(brokerMessages);

    if (filters) {
      const conditions = [];
      
      if (filters.orderId !== undefined) {
        conditions.push(eq(brokerMessages.orderId, filters.orderId));
      }
      if (filters.bidId !== undefined) {
        conditions.push(eq(brokerMessages.bidId, filters.bidId));
      }
      if (filters.offerId !== undefined) {
        conditions.push(eq(brokerMessages.offerId, filters.offerId));
      }
      if (filters.brokerId !== undefined) {
        conditions.push(eq(brokerMessages.brokerId, filters.brokerId));
      }
      if (filters.direction) {
        conditions.push(eq(brokerMessages.direction, filters.direction));
      }
      // CRITICAL: Filter by organizationId for data isolation
      if (filters.organizationId !== undefined) {
        conditions.push(matchOrgId(brokerMessages, filters.organizationId));
      }

      if (conditions.length > 0) {
        query = query.where(and(...conditions)) as any;
      }
    }

    return await query.orderBy(brokerMessages.createdAt);
  }

  async getBrokerMessage(id: number): Promise<BrokerMessage | undefined> {
    const [message] = await db
      .select()
      .from(brokerMessages)
      .where(eq(brokerMessages.id, id))
      .limit(1);
    return message || undefined;
  }

  async linkMessageToOrder(messageId: number, orderId: number): Promise<boolean> {
    const result = await db
      .update(brokerMessages)
      .set({ orderId })
      .where(eq(brokerMessages.id, messageId))
      .returning();
    return result.length > 0;
  }

  async linkMessagesToOrder(bidId: number, orderId: number): Promise<number> {
    const result = await db
      .update(brokerMessages)
      .set({ orderId })
      .where(eq(brokerMessages.bidId, bidId))
      .returning();
    return result.length;
  }

  async linkDocumentsToOrder(bidId: number, orderId: number): Promise<number> {
    const result = await db
      .update(orderDocuments)
      .set({ orderId })
      .where(and(
        eq(orderDocuments.bidId, bidId),
        isNull(orderDocuments.orderId)
      ))
      .returning();
    return result.length;
  }

  // Notifications
  async createNotification(insertNotification: InsertNotification): Promise<Notification> {
    const [notification] = await db
      .insert(notifications)
      .values(insertNotification)
      .returning();
    return notification;
  }

  async getNotifications(filters: {
    userId: number;
    organizationId: number | null;
    isRead?: boolean;
    limit?: number;
    offset?: number;
  }): Promise<{ notifications: Notification[]; total: number }> {
    const conditions = [
      eq(notifications.userId, filters.userId),
      matchOrgId(notifications, filters.organizationId),
    ];

    if (filters.isRead !== undefined) {
      conditions.push(eq(notifications.isRead, filters.isRead));
    }

    // Count total
    const [{ count: total }] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(notifications)
      .where(and(...conditions));

    // Get notifications with pagination
    const limit = filters.limit || 20;
    const offset = filters.offset || 0;

    const notificationsList = await db
      .select()
      .from(notifications)
      .where(and(...conditions))
      .orderBy(desc(notifications.createdAt))
      .limit(limit)
      .offset(offset);

    return {
      notifications: notificationsList,
      total,
    };
  }

  async getUnreadNotificationCount(userId: number, organizationId: number | null): Promise<number> {
    const [{ count }] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(notifications)
      .where(
        and(
          eq(notifications.userId, userId),
          matchOrgId(notifications, organizationId),
          eq(notifications.isRead, false)
        )
      );
    return count;
  }

  async markNotificationAsRead(id: number, userId: number, organizationId: number | null): Promise<boolean> {
    const result = await db
      .update(notifications)
      .set({ isRead: true, readAt: new Date() })
      .where(
        and(
          eq(notifications.id, id),
          eq(notifications.userId, userId),
          matchOrgId(notifications, organizationId)
        )
      )
      .returning();
    return result.length > 0;
  }

  async markAllNotificationsAsRead(userId: number, organizationId: number | null): Promise<number> {
    const result = await db
      .update(notifications)
      .set({ isRead: true, readAt: new Date() })
      .where(
        and(
          eq(notifications.userId, userId),
          matchOrgId(notifications, organizationId),
          eq(notifications.isRead, false)
        )
      )
      .returning();
    return result.length;
  }

  async deleteNotification(id: number, userId: number, organizationId: number | null): Promise<boolean> {
    const result = await db
      .delete(notifications)
      .where(
        and(
          eq(notifications.id, id),
          eq(notifications.userId, userId),
          matchOrgId(notifications, organizationId)
        )
      )
      .returning();
    return result.length > 0;
  }

  // Driver Messages (Driver-Dispatcher communication)
  async createDriverMessage(insertMessage: InsertDriverMessage): Promise<DriverMessage> {
    const [message] = await db
      .insert(driverMessages)
      .values(insertMessage)
      .returning();
    return message;
  }

  async getDriverMessages(driverId: number, organizationId?: number | null): Promise<DriverMessage[]> {
    const conditions = [eq(driverMessages.driverId, driverId)];
    
    if (organizationId !== undefined) {
      conditions.push(matchOrgId(driverMessages, organizationId));
    }
    
    return await db
      .select()
      .from(driverMessages)
      .where(and(...conditions))
      .orderBy(desc(driverMessages.createdAt));
  }

  async getDriverMessage(id: number): Promise<DriverMessage | undefined> {
    const [message] = await db
      .select()
      .from(driverMessages)
      .where(eq(driverMessages.id, id))
      .limit(1);
    return message || undefined;
  }

  async markDriverMessageAsRead(id: number): Promise<boolean> {
    const result = await db
      .update(driverMessages)
      .set({ isRead: true, readAt: new Date() })
      .where(eq(driverMessages.id, id))
      .returning();
    return result.length > 0;
  }

  async getUnreadDriverMessagesCount(driverId: number, organizationId?: number | null): Promise<number> {
    const conditions = [
      eq(driverMessages.driverId, driverId),
      eq(driverMessages.isRead, false)
    ];
    
    if (organizationId !== undefined) {
      conditions.push(matchOrgId(driverMessages, organizationId));
    }
    
    const [{ count }] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(driverMessages)
      .where(and(...conditions));
    return count;
  }

  async getUnreadDriverMessagesForDispatcher(organizationId?: number | null): Promise<DriverMessage[]> {
    const conditions = [
      eq(driverMessages.senderType, 'driver'),
      eq(driverMessages.isRead, false)
    ];
    
    if (organizationId !== undefined) {
      conditions.push(matchOrgId(driverMessages, organizationId));
    }
    
    return await db
      .select()
      .from(driverMessages)
      .where(and(...conditions))
      .orderBy(desc(driverMessages.createdAt));
  }
}

export const storage = new DatabaseStorage();
