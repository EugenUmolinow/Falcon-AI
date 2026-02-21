import { Request, Response } from 'express';
import { db } from '../db';
import { 
  loads, 
  loadBids, 
  vehicles, 
  orders, 
  orderLocations 
} from '../../shared/schema';
import { eq, desc } from 'drizzle-orm';

interface JSONRPCRequest {
  jsonrpc: string;
  method: string;
  params: any;
  id: number | string;
}

interface JSONRPCResponse {
  jsonrpc: string;
  result?: any;
  error?: {
    code: number;
    message: string;
  };
  id: number | string;
}

// JSONRPC Error Codes
const ERRORS = {
  PARSE_ERROR: -32700,
  INVALID_REQUEST: -32600,
  METHOD_NOT_FOUND: -32601,
  INVALID_PARAMS: -32602,
  INTERNAL_ERROR: -32603,
};

/**
 * postLoad - Creates a new load
 * Returns the ID of the created load
 */
async function postLoad(params: any): Promise<number> {
  const {
    pickUpAt,
    pickUpAtGeo,
    ASAP,
    pickUpDate,
    deliverTo,
    deliverToGeo,
    direct,
    deliveryDate,
    pieces,
    weight,
    hazardous,
    stackable,
    dockLevel,
    vehicleType,
    pays,
    note,
    company,
    email,
    phone,
  } = params;

  // Validate required fields
  if (!pickUpAt || typeof ASAP !== 'boolean' || !deliverTo || typeof direct !== 'boolean' || 
      typeof hazardous !== 'boolean' || typeof stackable !== 'boolean' || 
      typeof dockLevel !== 'boolean' || !vehicleType || !company || !email || !phone) {
    throw new Error('Missing required parameters');
  }

  const [load] = await db.insert(loads).values({
    pickUpAt,
    pickUpAtGeo,
    asap: ASAP,
    pickUpDate: pickUpDate ? new Date(pickUpDate) : null,
    deliverTo,
    deliverToGeo,
    direct,
    deliveryDate: deliveryDate ? new Date(deliveryDate) : null,
    pieces: pieces || 0,
    weight: weight || 0,
    hazardous,
    stackable,
    dockLevel,
    vehicleType,
    pays,
    notes: note,
    company,
    email,
    phone,
  }).returning();

  return load.id;
}

/**
 * getLoad - Returns load information by ID
 */
async function getLoad(params: any): Promise<any> {
  const { id } = params;

  if (!id) {
    throw new Error('Load ID is required');
  }

  const [load] = await db
    .select()
    .from(loads)
    .where(eq(loads.id, id));

  if (!load) {
    throw new Error('Load not found');
  }

  // Get bids for this load
  const bids = await db
    .select()
    .from(loadBids)
    .where(eq(loadBids.loadId, id))
    .orderBy(desc(loadBids.createdAt));

  return {
    id: load.id,
    pickUpAt: load.pickUpAt,
    deliverTo: load.deliverTo,
    contactName: load.company,
    contactPhone: load.phone,
    contactEmail: load.email,
    pickUpDate: load.pickUpDate?.toISOString(),
    deliveryDate: load.deliveryDate?.toISOString(),
    notes: load.notes,
    miles: load.miles,
    weight: load.weight,
    pieces: load.pieces,
    stackable: load.stackable,
    hazardous: load.hazardous,
    fastLoad: load.fastLoad,
    dockLevel: load.dockLevel,
    dims: load.dims || [0, 0, 0],
    suggestedTruck: load.suggestedTruck || load.vehicleType,
    bids: bids.map(bid => ({
      id: bid.id,
      brokerPrice: bid.brokerPrice,
      createdAt: bid.createdAt.toISOString(),
    })),
    pickUpAtGeo: load.pickUpAtGeo || null,
    deliverToGeo: load.deliverToGeo || null,
  };
}

/**
 * getOrder - Returns tracking information for a load by ID
 */
async function getOrder(params: any): Promise<any> {
  const { id } = params;

  if (!id) {
    throw new Error('Order ID is required');
  }

  const [order] = await db
    .select()
    .from(orders)
    .where(eq(orders.id, id));

  if (!order) {
    throw new Error('Order not found');
  }

  // Get vehicle information
  let vehicleInfo = null;
  if (order.assignedVehicleId) {
    const [vehicle] = await db
      .select()
      .from(vehicles)
      .where(eq(vehicles.id, order.assignedVehicleId));
    
    if (vehicle) {
      const status = vehicle.status || 'out_of_service';
      vehicleInfo = {
        id: vehicle.id,
        type: vehicle.vehicleType,
        payload: vehicle.payloadLbs,
        size: vehicle.size ? vehicle.size.split('x').map(Number) : null,
        door: null,
        equipment: null,
        dock: 'None',
        status: status === 'available' ? 0 : status === 'in_service' ? 1 : 2,
        make: vehicle.makeModel?.split(' ')[0] || '',
        model: vehicle.makeModel?.split(' ').slice(1).join(' ') || '',
        year: vehicle.year || null,
        statusName: status.toUpperCase().replace('_', ' '),
      };
    }
  }

  // Get location history
  const locations = await db
    .select()
    .from(orderLocations)
    .where(eq(orderLocations.orderId, order.id))
    .orderBy(desc(orderLocations.createdAt))
    .limit(10);

  return {
    id: order.id,
    status: order.status,
    pickUpAt: order.pickupAddress,
    deliverTo: order.deliveryAddress,
    vehicle: vehicleInfo,
    locations: locations.map(loc => ({
      id: loc.id,
      lat: loc.lat,
      lng: loc.lng,
      accuracy: loc.accuracy,
      speed: loc.speed,
      zip: loc.zip,
      state: loc.state,
      city: loc.city,
      createdAt: loc.createdAt.toISOString(),
    })),
    pickUpAtGeo: [order.pickupLat, order.pickupLng],
    deliverToGeo: [order.deliveryLat, order.deliveryLng],
    statusName: order.status.toUpperCase().replace('_', ' '),
    shippingId: order.orderNumber,
    companyName: order.carrierCompany,
    eta: order.eta,
    left: order.distanceLeftMiles,
    heading: order.currentHeading,
  };
}

/**
 * getVehicles - Returns list of active vehicles
 */
async function getVehicles(): Promise<any[]> {
  const vehiclesList = await db
    .select()
    .from(vehicles)
    .where(eq(vehicles.status, 'in_service'))
    .limit(100);

  return vehiclesList.map(vehicle => ({
    id: vehicle.id,
    type: vehicle.vehicleType,
    size: vehicle.size ? vehicle.size.split('x').map(Number) : null,
    door: null,
    equipment: [],
    dock: 'None',
    status: 1, // IN SERVICE
    payload: vehicle.payloadLbs,
    availableCity: vehicle.location,
    availableDate: vehicle.availableDate?.toISOString() || null,
    make: vehicle.makeModel?.split(' ')[0] || '',
    model: vehicle.makeModel?.split(' ').slice(1).join(' ') || '',
    year: vehicle.year || null,
    locationGeo: [vehicle.lat, vehicle.lng],
    availableGeo: [vehicle.lat, vehicle.lng],
    statusName: 'IN SERVICE',
    vin: vehicle.vin,
  }));
}

/**
 * Main JSONRPC handler
 */
export async function handleJSONRPC(req: Request, res: Response) {
  try {
    const request: JSONRPCRequest = req.body;

    // Validate JSONRPC version
    if (request.jsonrpc !== '2.0') {
      return res.json({
        jsonrpc: '2.0',
        error: {
          code: ERRORS.INVALID_REQUEST,
          message: 'Invalid JSONRPC version',
        },
        id: request.id || null,
      });
    }

    let result: any;

    // Route to appropriate method
    switch (request.method) {
      case 'postLoad':
        result = await postLoad(request.params);
        break;

      case 'getLoad':
        result = await getLoad(request.params);
        break;

      case 'getOrder':
        result = await getOrder(request.params);
        break;

      case 'getVehicles':
        result = await getVehicles();
        break;

      default:
        return res.json({
          jsonrpc: '2.0',
          error: {
            code: ERRORS.METHOD_NOT_FOUND,
            message: `Method '${request.method}' not found`,
          },
          id: request.id,
        });
    }

    // Send successful response
    const response: JSONRPCResponse = {
      jsonrpc: '2.0',
      result,
      id: request.id,
    };

    res.json(response);
  } catch (error: any) {
    console.error('JSONRPC Error:', error);

    res.json({
      jsonrpc: '2.0',
      error: {
        code: ERRORS.INTERNAL_ERROR,
        message: error.message || 'Internal server error',
      },
      id: req.body?.id || null,
    });
  }
}
