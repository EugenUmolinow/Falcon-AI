import { Router } from 'express';
import { db } from '../db';
import { 
  orders,
  orderLocations, 
  loads,
  vehicles 
} from '../../shared/schema';
import { eq, desc, sql, and } from 'drizzle-orm';
import { requireLicense } from '../middleware/license';
import { seedTrackingData } from '../seed-tracking-data';

const router = Router();

/**
 * POST /api/tracking/seed - Seed virtual tracking data (development only)
 * This route is NOT protected by license middleware for easy development seeding
 */
router.post('/seed', async (req, res) => {
  try {
    if (process.env.NODE_ENV !== 'development') {
      return res.status(403).json({ message: 'Seed endpoint only available in development' });
    }

    await seedTrackingData();
    res.json({ message: 'Tracking data seeded successfully' });
  } catch (error: any) {
    console.error('Error seeding tracking data:', error);
    res.status(500).json({ message: error.message });
  }
});

/**
 * GET /api/tracking/active - Get active tracking orders with latest locations
 * Public in development mode to show demo data, requires license in production
 */
router.get('/active', async (req, res) => {
  // In production, check license manually (inline to avoid middleware issues)
  if (process.env.NODE_ENV !== 'development') {
    if (!(req as any).isAuthenticated || !(req as any).isAuthenticated()) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const user = req.user as any;
    const userLicense = user.licenseType || 'dispatcher';
    
    // 'full' license grants access to everything
    if (userLicense !== 'full') {
      // Check for tracker license
      if (userLicense !== 'tracker') {
        return res.status(403).json({ 
          message: 'Access denied. Required license: tracker or full',
          userLicense,
          requiredLicense: ['tracker', 'full'],
        });
      }
    }
  }
  
  // Authorized in production or in development mode - proceed
  await getActiveTrackingOrders(req, res);
});

// Helper function for getting active tracking orders
async function getActiveTrackingOrders(req: any, res: any) {
  try {
    // Extract organizationId for multi-tenant isolation
    const organizationId = req.user?.organizationId ?? null;

    // Get all orders (not just in transit) to show different statuses
    // Filter by organizationId if authenticated
    let ordersQuery = db.select().from(orders);
    if (organizationId !== null) {
      ordersQuery = ordersQuery.where(eq(orders.organizationId, organizationId));
    }
    const activeOrders = await ordersQuery.orderBy(desc(orders.updatedAt));

    // Get latest location for each order
    const ordersWithLocations = await Promise.all(
      activeOrders.map(async (order) => {
        const [latestLocation] = await db
          .select()
          .from(orderLocations)
          .where(eq(orderLocations.orderId, order.id))
          .orderBy(desc(orderLocations.createdAt))
          .limit(1);

        let vehicle = null;
        if (order.assignedVehicleId) {
          // Verify vehicle belongs to same organization
          let vehicleQuery = db
            .select()
            .from(vehicles)
            .where(eq(vehicles.id, order.assignedVehicleId));
          
          if (organizationId !== null) {
            vehicleQuery = vehicleQuery.where(eq(vehicles.organizationId, organizationId));
          }
          
          const [v] = await vehicleQuery;
          vehicle = v || null;
        }

        return {
          ...order,
          latestLocation: latestLocation || null,
          vehicle,
        };
      })
    );

    res.json(ordersWithLocations);
  } catch (error: any) {
    console.error('Error fetching active tracking:', error);
    res.status(500).json({ message: error.message });
  }
}

/**
 * GET /api/tracking/orders/:id - Get tracking order by ID with locations (GPS history)
 * NOTE: This endpoint is placed BEFORE license middleware to allow public access to route visualization
 */
router.get('/orders/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    // Extract organizationId for multi-tenant isolation
    const organizationId = req.user?.organizationId ?? null;

    // Query order with organizationId filtering
    let orderQuery = db
      .select()
      .from(orders)
      .where(eq(orders.id, parseInt(id)));
    
    if (organizationId !== null) {
      orderQuery = orderQuery.where(eq(orders.organizationId, organizationId));
    }
    
    const [order] = await orderQuery;

    if (!order) {
      return res.status(404).json({ message: 'Tracking order not found' });
    }

    // Get vehicle info - verify it belongs to same organization
    let vehicle = null;
    if (order.assignedVehicleId) {
      let vehicleQuery = db
        .select()
        .from(vehicles)
        .where(eq(vehicles.id, order.assignedVehicleId));
      
      if (organizationId !== null) {
        vehicleQuery = vehicleQuery.where(eq(vehicles.organizationId, organizationId));
      }
      
      const [v] = await vehicleQuery;
      vehicle = v || null;
    }

    // Get location history - orderLocations are already filtered through the order
    const locations = await db
      .select()
      .from(orderLocations)
      .where(eq(orderLocations.orderId, order.id))
      .orderBy(desc(orderLocations.createdAt))
      .limit(50);

    res.json({
      ...order,
      vehicle,
      gpsHistory: locations,
    });
  } catch (error: any) {
    console.error('Error fetching tracking order:', error);
    res.status(500).json({ message: error.message });
  }
});

// All other tracking routes require tracker or full license
router.use(requireLicense(['tracker', 'full']));

/**
 * GET /api/tracking/orders - Get all tracking orders
 */
router.get('/orders', async (req, res) => {
  try {
    // Extract organizationId for multi-tenant isolation
    const organizationId = req.user?.organizationId ?? null;

    // Query orders with organizationId filtering
    let ordersQuery = db
      .select({
        id: orders.id,
        orderNumber: orders.orderNumber,
        status: orders.status,
        pickupAddress: orders.pickupAddress,
        deliveryAddress: orders.deliveryAddress,
        pickupLat: orders.pickupLat,
        pickupLng: orders.pickupLng,
        deliveryLat: orders.deliveryLat,
        deliveryLng: orders.deliveryLng,
        eta: orders.eta,
        distanceLeftMiles: orders.distanceLeftMiles,
        assignedVehicleId: orders.assignedVehicleId,
        carrierCompany: orders.carrierCompany,
        createdAt: orders.createdAt,
        updatedAt: orders.updatedAt,
      })
      .from(orders);
    
    if (organizationId !== null) {
      ordersQuery = ordersQuery.where(eq(orders.organizationId, organizationId));
    }
    
    const allOrders = await ordersQuery.orderBy(desc(orders.createdAt));

    res.json(allOrders);
  } catch (error: any) {
    console.error('Error fetching tracking orders:', error);
    res.status(500).json({ message: error.message });
  }
});

/**
 * POST /api/tracking/orders - Create new tracking order
 */
router.post('/orders', async (req, res) => {
  try {
    const {
      orderNumber,
      pickupAddress,
      deliveryAddress,
      pickupLat,
      pickupLng,
      deliveryLat,
      deliveryLng,
      assignedVehicleId,
      carrierCompany,
    } = req.body;

    if (!orderNumber || !pickupAddress || !deliveryAddress) {
      return res.status(400).json({ 
        message: 'Missing required fields: orderNumber, pickupAddress, deliveryAddress' 
      });
    }

    // Extract organizationId for multi-tenant isolation
    const organizationId = req.user?.organizationId ?? null;
    const userId = req.user?.id || 1;

    // If assignedVehicleId is provided, verify it belongs to the same organization
    if (assignedVehicleId && organizationId !== null) {
      let vehicleQuery = db
        .select()
        .from(vehicles)
        .where(eq(vehicles.id, assignedVehicleId));
      
      vehicleQuery = vehicleQuery.where(eq(vehicles.organizationId, organizationId));
      
      const [vehicle] = await vehicleQuery;
      
      if (!vehicle) {
        return res.status(403).json({ 
          message: 'Vehicle does not belong to your organization' 
        });
      }
    }

    const [order] = await db.insert(orders).values({
      organizationId,
      userId,
      orderNumber,
      pickupAddress,
      deliveryAddress,
      pickupLat,
      pickupLng,
      deliveryLat,
      deliveryLng,
      assignedVehicleId,
      carrierCompany,
      status: 'new',
    }).returning();

    res.json(order);
  } catch (error: any) {
    console.error('Error creating tracking order:', error);
    res.status(500).json({ message: error.message });
  }
});

/**
 * PATCH /api/tracking/orders/:id - Update tracking order
 */
router.patch('/orders/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    
    // Extract organizationId for multi-tenant isolation
    const organizationId = req.user?.organizationId ?? null;

    // First, verify the order exists and belongs to the organization
    let verifyQuery = db
      .select()
      .from(orders)
      .where(eq(orders.id, parseInt(id)));
    
    if (organizationId !== null) {
      verifyQuery = verifyQuery.where(eq(orders.organizationId, organizationId));
    }
    
    const [existingOrder] = await verifyQuery;
    
    if (!existingOrder) {
      return res.status(404).json({ message: 'Tracking order not found' });
    }

    // If updating assignedVehicleId, verify the vehicle belongs to the same organization
    if (updates.assignedVehicleId && organizationId !== null) {
      let vehicleQuery = db
        .select()
        .from(vehicles)
        .where(eq(vehicles.id, updates.assignedVehicleId));
      
      vehicleQuery = vehicleQuery.where(eq(vehicles.organizationId, organizationId));
      
      const [vehicle] = await vehicleQuery;
      
      if (!vehicle) {
        return res.status(403).json({ 
          message: 'Vehicle does not belong to your organization' 
        });
      }
    }

    // Update the order
    let updateQuery = db
      .update(orders)
      .set({
        ...updates,
        updatedAt: new Date(),
      })
      .where(eq(orders.id, parseInt(id)));
    
    if (organizationId !== null) {
      updateQuery = updateQuery.where(eq(orders.organizationId, organizationId));
    }
    
    const [order] = await updateQuery.returning();

    if (!order) {
      return res.status(404).json({ message: 'Tracking order not found' });
    }

    res.json(order);
  } catch (error: any) {
    console.error('Error updating tracking order:', error);
    res.status(500).json({ message: error.message });
  }
});

/**
 * POST /api/tracking/locations - Add location update
 */
router.post('/locations', async (req, res) => {
  try {
    const {
      orderId,
      lat,
      lng,
      accuracy,
      speed,
      heading,
      zip,
      state,
      city,
    } = req.body;

    if (!orderId || lat === undefined || lng === undefined) {
      return res.status(400).json({ 
        message: 'Missing required fields: orderId, lat, lng' 
      });
    }

    // Extract organizationId for multi-tenant isolation
    const organizationId = req.user?.organizationId ?? null;

    // Verify the order exists and belongs to the organization before adding location
    let orderQuery = db
      .select()
      .from(orders)
      .where(eq(orders.id, orderId));
    
    if (organizationId !== null) {
      orderQuery = orderQuery.where(eq(orders.organizationId, organizationId));
    }
    
    const [order] = await orderQuery;
    
    if (!order) {
      return res.status(404).json({ 
        message: 'Order not found or does not belong to your organization' 
      });
    }

    const [location] = await db.insert(orderLocations).values({
      orderId,
      lat,
      lng,
      accuracy: accuracy || 10,
      speed: speed || 0,
      heading,
      zip,
      state,
      city,
    }).returning();

    res.json(location);
  } catch (error: any) {
    console.error('Error adding location:', error);
    res.status(500).json({ message: error.message });
  }
});

export default router;
