import { Request, Response } from 'express';
import { db } from '../db';
import { 
  organizations, 
  drivers, 
  vehicles, 
  units,
  carriers,
  owners
} from '../../shared/schema';
import { eq, and, or, sql } from 'drizzle-orm';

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
    data?: any;
  };
  id: number | string;
}

const ERRORS = {
  PARSE_ERROR: -32700,
  INVALID_REQUEST: -32600,
  METHOD_NOT_FOUND: -32601,
  INVALID_PARAMS: -32602,
  INTERNAL_ERROR: -32603,
  UNAUTHORIZED: -32001,
  NOT_FOUND: -32004,
  CONFLICT: -32009,
};

async function authenticateRequest(req: Request): Promise<number | null> {
  const authHeader = req.headers.authorization;
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  
  const token = authHeader.substring(7);
  
  const [org] = await db
    .select({ id: organizations.id })
    .from(organizations)
    .where(eq(organizations.crm2ApiToken, token))
    .limit(1);
  
  return org?.id || null;
}

// ===================== OWNER (Vehicle Proprietor) Methods =====================

async function createOwner(params: any, organizationId: number): Promise<any> {
  const { id, name, abbreviation, firstName, lastName, address, city, state, zip, phones, taxpayerId, email } = params;
  
  if (!id) {
    throw { code: ERRORS.INVALID_PARAMS, message: 'id is required' };
  }
  
  const [existing] = await db
    .select({ id: owners.id })
    .from(owners)
    .where(and(
      eq(owners.crm2ExternalId, id),
      eq(owners.organizationId, organizationId)
    ))
    .limit(1);
  
  if (existing) {
    throw { code: ERRORS.CONFLICT, message: `Owner with external id ${id} already exists` };
  }
  
  const phonesJson = phones ? JSON.stringify(phones) : null;
  
  const [owner] = await db.insert(owners).values({
    organizationId,
    crm2ExternalId: id,
    companyName: name || null,
    abbreviation: abbreviation || null,
    firstName: firstName || null,
    lastName: lastName || null,
    address: address || null,
    city: city || null,
    state: state || null,
    zip: zip || null,
    email: email || null,
    phones: phonesJson,
    taxpayerId: taxpayerId || null,
    source: 'crm2',
  }).returning();
  
  return { id, abbreviation: abbreviation || null, internalId: owner.id, status: 'created' };
}

async function updateOwner(params: any, organizationId: number): Promise<any> {
  const { id, name, abbreviation, firstName, lastName, address, city, state, zip, phones, taxpayerId, email } = params;
  
  if (!id) {
    throw { code: ERRORS.INVALID_PARAMS, message: 'id is required' };
  }
  
  const [owner] = await db
    .select()
    .from(owners)
    .where(and(
      eq(owners.crm2ExternalId, id),
      eq(owners.organizationId, organizationId)
    ))
    .limit(1);
  
  if (!owner) {
    throw { code: ERRORS.NOT_FOUND, message: `Owner with external id ${id} not found` };
  }
  
  const phonesJson = phones ? JSON.stringify(phones) : owner.phones;
  
  await db.update(owners)
    .set({
      companyName: name ?? owner.companyName,
      abbreviation: abbreviation ?? owner.abbreviation,
      firstName: firstName ?? owner.firstName,
      lastName: lastName ?? owner.lastName,
      address: address ?? owner.address,
      city: city ?? owner.city,
      state: state ?? owner.state,
      zip: zip ?? owner.zip,
      email: email ?? owner.email,
      phones: phonesJson,
      taxpayerId: taxpayerId ?? owner.taxpayerId,
      updatedAt: new Date(),
    })
    .where(eq(owners.id, owner.id));
  
  return { id, abbreviation: owner.abbreviation, internalId: owner.id, status: 'updated' };
}

async function getOwner(params: any, organizationId: number): Promise<any> {
  const { id } = params;
  
  if (!id) {
    throw { code: ERRORS.INVALID_PARAMS, message: 'id is required' };
  }
  
  const [owner] = await db
    .select()
    .from(owners)
    .where(and(
      eq(owners.crm2ExternalId, id),
      eq(owners.organizationId, organizationId)
    ))
    .limit(1);
  
  if (!owner) {
    throw { code: ERRORS.NOT_FOUND, message: `Owner with external id ${id} not found` };
  }
  
  return {
    id: owner.crm2ExternalId,
    name: owner.companyName,
    abbreviation: owner.abbreviation,
    firstName: owner.firstName,
    lastName: owner.lastName,
    address: owner.address,
    city: owner.city,
    state: owner.state,
    zip: owner.zip,
    email: owner.email,
    phones: owner.phones ? JSON.parse(owner.phones) : [],
    taxpayerId: owner.taxpayerId,
    internalId: owner.id,
  };
}

async function getOwnersList(params: any, organizationId: number): Promise<any> {
  const ownersList = await db
    .select()
    .from(owners)
    .where(and(
      eq(owners.organizationId, organizationId),
      eq(owners.source, 'crm2')
    ));
  
  return ownersList.map(owner => ({
    id: owner.crm2ExternalId,
    name: owner.companyName,
    abbreviation: owner.abbreviation,
    firstName: owner.firstName,
    lastName: owner.lastName,
    city: owner.city,
    state: owner.state,
    email: owner.email,
    internalId: owner.id,
  }));
}

// ===================== DRIVER Methods =====================

async function createDriver(params: any, organizationId: number): Promise<any> {
  const { 
    code, id, firstName, lastName, phones, gender, hiredAt,
    address, city, state, zip, email, cdlNumber, cdlState, cdlExpiry
  } = params;
  
  const driverCode = code || (id ? String(id) : null);
  
  if (!driverCode || !firstName || !lastName) {
    throw { code: ERRORS.INVALID_PARAMS, message: 'code (or id), firstName and lastName are required' };
  }
  
  const [existing] = await db
    .select({ id: drivers.id })
    .from(drivers)
    .where(and(
      eq(drivers.code, driverCode),
      eq(drivers.organizationId, organizationId)
    ))
    .limit(1);
  
  if (existing) {
    throw { code: ERRORS.CONFLICT, message: `Driver with code ${driverCode} already exists` };
  }
  
  const [carrier] = await db
    .select({ id: carriers.id })
    .from(carriers)
    .where(eq(carriers.organizationId, organizationId))
    .limit(1);
  
  if (!carrier) {
    throw { code: ERRORS.INTERNAL_ERROR, message: 'No carrier found for organization' };
  }
  
  const phonesJson = phones ? JSON.stringify(phones) : null;
  const primaryPhone = phones && phones.length > 0 ? phones[0] : null;
  
  const [driver] = await db.insert(drivers).values({
    organizationId,
    carrierId: carrier.id,
    code: driverCode,
    crm2ExternalId: id || null,
    source: 'crm2',
    firstName,
    lastName,
    name: `${firstName} ${lastName}`,
    phone: primaryPhone,
    phones: phonesJson,
    email: email || null,
    gender: gender || null,
    hiredAt: hiredAt ? new Date(hiredAt) : null,
    address: address || null,
    city: city || null,
    state: state || null,
    zip: zip || null,
    cdlNumber: cdlNumber || null,
    cdlState: cdlState || null,
    cdlExpiry: cdlExpiry ? new Date(cdlExpiry) : null,
    status: 'available',
  }).returning();
  
  return { code: driverCode, internalId: driver.id, status: 'created' };
}

async function updateDriver(params: any, organizationId: number): Promise<any> {
  const { 
    code, id, firstName, lastName, phones, gender, hiredAt,
    address, city, state, zip, email, cdlNumber, cdlState, cdlExpiry, status
  } = params;
  
  const driverCode = code || (id ? String(id) : null);
  
  if (!driverCode) {
    throw { code: ERRORS.INVALID_PARAMS, message: 'code (or id) is required' };
  }
  
  const [driver] = await db
    .select()
    .from(drivers)
    .where(and(
      eq(drivers.code, driverCode),
      eq(drivers.organizationId, organizationId)
    ))
    .limit(1);
  
  if (!driver) {
    throw { code: ERRORS.NOT_FOUND, message: `Driver with code ${driverCode} not found` };
  }
  
  const phonesJson = phones ? JSON.stringify(phones) : driver.phones;
  const primaryPhone = phones && phones.length > 0 ? phones[0] : driver.phone;
  const fullName = (firstName || driver.firstName) + ' ' + (lastName || driver.lastName);
  
  await db.update(drivers)
    .set({
      firstName: firstName || driver.firstName,
      lastName: lastName || driver.lastName,
      name: fullName,
      phone: primaryPhone,
      phones: phonesJson,
      email: email ?? driver.email,
      gender: gender ?? driver.gender,
      hiredAt: hiredAt ? new Date(hiredAt) : driver.hiredAt,
      address: address ?? driver.address,
      city: city ?? driver.city,
      state: state ?? driver.state,
      zip: zip ?? driver.zip,
      cdlNumber: cdlNumber ?? driver.cdlNumber,
      cdlState: cdlState ?? driver.cdlState,
      cdlExpiry: cdlExpiry ? new Date(cdlExpiry) : driver.cdlExpiry,
      status: status || driver.status,
      updatedAt: new Date(),
    })
    .where(eq(drivers.id, driver.id));
  
  return { code: driverCode, internalId: driver.id, status: 'updated' };
}

async function getDriver(params: any, organizationId: number): Promise<any> {
  const { code, id } = params;
  
  const driverCode = code || (id ? String(id) : null);
  
  if (!driverCode) {
    throw { code: ERRORS.INVALID_PARAMS, message: 'code (or id) is required' };
  }
  
  const [driver] = await db
    .select()
    .from(drivers)
    .where(and(
      eq(drivers.code, driverCode),
      eq(drivers.organizationId, organizationId)
    ))
    .limit(1);
  
  if (!driver) {
    throw { code: ERRORS.NOT_FOUND, message: `Driver with code ${driverCode} not found` };
  }
  
  return {
    code: driver.code,
    firstName: driver.firstName,
    lastName: driver.lastName,
    phones: driver.phones ? JSON.parse(driver.phones) : [],
    email: driver.email,
    gender: driver.gender,
    hiredAt: driver.hiredAt?.toISOString(),
    address: driver.address,
    city: driver.city,
    state: driver.state,
    zip: driver.zip,
    cdlNumber: driver.cdlNumber,
    cdlState: driver.cdlState,
    cdlExpiry: driver.cdlExpiry?.toISOString(),
    status: driver.status,
    internalId: driver.id,
  };
}

async function getDriversList(params: any, organizationId: number): Promise<any> {
  const driverList = await db
    .select()
    .from(drivers)
    .where(and(
      eq(drivers.organizationId, organizationId),
      eq(drivers.source, 'crm2'),
      eq(drivers.isDeleted, false)
    ));
  
  return driverList.map(driver => ({
    code: driver.code,
    firstName: driver.firstName,
    lastName: driver.lastName,
    status: driver.status,
    internalId: driver.id,
  }));
}

// ===================== VEHICLE Methods =====================

async function createVehicle(params: any, organizationId: number): Promise<any> {
  const { 
    code, id, unitNumber, vin, vehicleType, make, model, year, size, door, 
    payloadLbs, equipment, isDockHigh, licensePlate, licenseState, 
    licenseExpiryDate, insuranceExpires, status, drivers: driverCodes, ownerId: ownerExternalId
  } = params;
  
  const vehicleCode = code || (id ? String(id) : null);
  
  if (!vehicleCode || !vin || !vehicleType) {
    throw { code: ERRORS.INVALID_PARAMS, message: 'code (or id), vin and vehicleType are required' };
  }
  
  const [existingVehicle] = await db
    .select({ id: vehicles.id })
    .from(vehicles)
    .where(and(
      eq(vehicles.code, vehicleCode),
      eq(vehicles.organizationId, organizationId)
    ))
    .limit(1);
  
  if (existingVehicle) {
    throw { code: ERRORS.CONFLICT, message: `Vehicle with code ${vehicleCode} already exists` };
  }
  
  const [carrier] = await db
    .select({ id: carriers.id, companyName: carriers.companyName })
    .from(carriers)
    .where(eq(carriers.organizationId, organizationId))
    .limit(1);
  
  if (!carrier) {
    throw { code: ERRORS.INTERNAL_ERROR, message: 'No carrier found for organization' };
  }
  
  let resolvedOwnerId: number | null = null;
  if (ownerExternalId) {
    const [owner] = await db
      .select({ id: owners.id })
      .from(owners)
      .where(and(
        eq(owners.crm2ExternalId, ownerExternalId),
        eq(owners.organizationId, organizationId)
      ))
      .limit(1);
    resolvedOwnerId = owner?.id || null;
  }
  
  let primaryDriverId: number | null = null;
  let secondDriverId: number | null = null;
  
  if (driverCodes && driverCodes.length > 0) {
    const driverCode1 = String(driverCodes[0]);
    const d1Result = await db
      .select({ id: drivers.id })
      .from(drivers)
      .where(and(
        eq(drivers.code, driverCode1),
        eq(drivers.organizationId, organizationId)
      ))
      .limit(1);
    primaryDriverId = d1Result[0]?.id || null;
    
    if (driverCodes.length > 1) {
      const driverCode2 = String(driverCodes[1]);
      const d2Result = await db
        .select({ id: drivers.id })
        .from(drivers)
        .where(and(
          eq(drivers.code, driverCode2),
          eq(drivers.organizationId, organizationId)
        ))
        .limit(1);
      secondDriverId = d2Result[0]?.id || null;
    }
  }
  
  const equipmentJson = equipment ? JSON.stringify(equipment) : null;
  
  const vehicleResult = await db.insert(vehicles).values({
    organizationId,
    carrierId: carrier.id,
    ownerId: resolvedOwnerId,
    code: vehicleCode,
    crm2ExternalId: id || null,
    source: 'crm2',
    vin,
    company: carrier.companyName,
    vehicleType,
    make: make || null,
    model: model || null,
    makeModel: make && model ? `${make} ${model}` : null,
    year: year || null,
    size: size || null,
    door: door || null,
    payloadLbs: payloadLbs || null,
    equipment: equipmentJson,
    isDockHigh: isDockHigh || false,
    licensePlate: licensePlate || null,
    licenseState: licenseState || null,
    licenseExpiryDate: licenseExpiryDate ? new Date(licenseExpiryDate) : null,
    insuranceExpires: insuranceExpires ? new Date(insuranceExpires) : null,
    status: status || 'available',
    lat: 0,
    lng: 0,
  }).returning();
  
  const vehicle = vehicleResult[0];
  const finalUnitNumber = unitNumber || vehicleCode;
  
  const unitResult = await db.insert(units).values({
    organizationId,
    code: vehicleCode,
    crm2ExternalId: id || null,
    source: 'crm2',
    unitNumber: finalUnitNumber,
    currentVehicleId: vehicle.id,
    currentDriverId: primaryDriverId,
    secondDriverId: secondDriverId,
    status: status || 'available',
  }).returning();
  
  const unit = unitResult[0];
  
  await db.update(vehicles)
    .set({ currentUnitId: unit.id })
    .where(eq(vehicles.id, vehicle.id));
  
  return { 
    code: vehicleCode, 
    vehicleInternalId: vehicle.id, 
    unitInternalId: unit.id, 
    unitNumber: finalUnitNumber,
    status: 'created' 
  };
}

async function updateVehicle(params: any, organizationId: number): Promise<any> {
  const { 
    code, id, unitNumber, vehicleType, make, model, year, size, door, 
    payloadLbs, equipment, isDockHigh, licensePlate, licenseState, 
    licenseExpiryDate, insuranceExpires, status, drivers: driverCodes, ownerId: ownerExternalId
  } = params;
  
  const vehicleCode = code || (id ? String(id) : null);
  
  if (!vehicleCode) {
    throw { code: ERRORS.INVALID_PARAMS, message: 'code (or id) is required' };
  }
  
  const [vehicle] = await db
    .select()
    .from(vehicles)
    .where(and(
      eq(vehicles.code, vehicleCode),
      eq(vehicles.organizationId, organizationId)
    ))
    .limit(1);
  
  if (!vehicle) {
    throw { code: ERRORS.NOT_FOUND, message: `Vehicle with code ${vehicleCode} not found` };
  }
  
  let resolvedOwnerId: number | null | undefined = undefined;
  if (ownerExternalId !== undefined) {
    if (ownerExternalId === null) {
      resolvedOwnerId = null;
    } else {
      const [owner] = await db
        .select({ id: owners.id })
        .from(owners)
        .where(and(
          eq(owners.crm2ExternalId, ownerExternalId),
          eq(owners.organizationId, organizationId)
        ))
        .limit(1);
      resolvedOwnerId = owner?.id || null;
    }
  }
  
  let primaryDriverId: number | null | undefined = undefined;
  let secondDriverId: number | null | undefined = undefined;
  
  if (driverCodes !== undefined) {
    if (driverCodes.length > 0) {
      const driverCode1 = String(driverCodes[0]);
      const [d1] = await db
        .select({ id: drivers.id })
        .from(drivers)
        .where(and(
          eq(drivers.code, driverCode1),
          eq(drivers.organizationId, organizationId)
        ))
        .limit(1);
      primaryDriverId = d1?.id || null;
      
      if (driverCodes.length > 1) {
        const driverCode2 = String(driverCodes[1]);
        const [d2] = await db
          .select({ id: drivers.id })
          .from(drivers)
          .where(and(
            eq(drivers.code, driverCode2),
            eq(drivers.organizationId, organizationId)
          ))
          .limit(1);
        secondDriverId = d2?.id || null;
      } else {
        secondDriverId = null;
      }
    } else {
      primaryDriverId = null;
      secondDriverId = null;
    }
  }
  
  const equipmentJson = equipment ? JSON.stringify(equipment) : vehicle.equipment;
  const makeModel = (make || vehicle.make) && (model || vehicle.model) 
    ? `${make || vehicle.make} ${model || vehicle.model}` 
    : vehicle.makeModel;
  
  const vehicleUpdates: any = {
      vehicleType: vehicleType || vehicle.vehicleType,
      make: make ?? vehicle.make,
      model: model ?? vehicle.model,
      makeModel,
      year: year ?? vehicle.year,
      size: size ?? vehicle.size,
      door: door ?? vehicle.door,
      payloadLbs: payloadLbs ?? vehicle.payloadLbs,
      equipment: equipmentJson,
      isDockHigh: isDockHigh ?? vehicle.isDockHigh,
      licensePlate: licensePlate ?? vehicle.licensePlate,
      licenseState: licenseState ?? vehicle.licenseState,
      licenseExpiryDate: licenseExpiryDate ? new Date(licenseExpiryDate) : vehicle.licenseExpiryDate,
      insuranceExpires: insuranceExpires ? new Date(insuranceExpires) : vehicle.insuranceExpires,
      status: status || vehicle.status,
      updatedAt: new Date(),
    };
  
  if (resolvedOwnerId !== undefined) {
    vehicleUpdates.ownerId = resolvedOwnerId;
  }
  
  await db.update(vehicles)
    .set(vehicleUpdates)
    .where(eq(vehicles.id, vehicle.id));
  
  const [unit] = await db
    .select()
    .from(units)
    .where(and(
      eq(units.code, vehicleCode),
      eq(units.organizationId, organizationId)
    ))
    .limit(1);
  
  if (unit) {
    const unitUpdates: any = {
      status: status || unit.status,
      updatedAt: new Date(),
    };
    
    if (unitNumber) {
      unitUpdates.unitNumber = unitNumber;
    }
    if (primaryDriverId !== undefined) {
      unitUpdates.currentDriverId = primaryDriverId;
    }
    if (secondDriverId !== undefined) {
      unitUpdates.secondDriverId = secondDriverId;
    }
    
    await db.update(units)
      .set(unitUpdates)
      .where(eq(units.id, unit.id));
  }
  
  return { code: vehicleCode, vehicleInternalId: vehicle.id, unitInternalId: unit?.id, status: 'updated' };
}

async function rejectVehicle(params: any, organizationId: number): Promise<any> {
  const { code, id, reason } = params;
  
  const vehicleCode = code || (id ? String(id) : null);
  
  if (!vehicleCode) {
    throw { code: ERRORS.INVALID_PARAMS, message: 'code (or id) is required' };
  }
  
  const [vehicle] = await db
    .select()
    .from(vehicles)
    .where(and(
      eq(vehicles.code, vehicleCode),
      eq(vehicles.organizationId, organizationId)
    ))
    .limit(1);
  
  if (!vehicle) {
    throw { code: ERRORS.NOT_FOUND, message: `Vehicle with code ${vehicleCode} not found` };
  }
  
  await db.update(vehicles)
    .set({
      status: 'retired',
      isDeleted: true,
      updatedAt: new Date(),
    })
    .where(eq(vehicles.id, vehicle.id));
  
  const [unit] = await db
    .select()
    .from(units)
    .where(and(
      eq(units.code, vehicleCode),
      eq(units.organizationId, organizationId)
    ))
    .limit(1);
  
  if (unit) {
    await db.update(units)
      .set({
        status: 'not_available',
        currentDriverId: null,
        secondDriverId: null,
        updatedAt: new Date(),
      })
      .where(eq(units.id, unit.id));
  }
  
  return { code: vehicleCode, status: 'rejected', reason };
}

async function rejectDriver(params: any, organizationId: number): Promise<any> {
  const { code, id, reason } = params;
  
  const driverCode = code || (id ? String(id) : null);
  
  if (!driverCode) {
    throw { code: ERRORS.INVALID_PARAMS, message: 'code (or id) is required' };
  }
  
  const [driver] = await db
    .select()
    .from(drivers)
    .where(and(
      eq(drivers.code, driverCode),
      eq(drivers.organizationId, organizationId)
    ))
    .limit(1);
  
  if (!driver) {
    throw { code: ERRORS.NOT_FOUND, message: `Driver with code ${driverCode} not found` };
  }
  
  await db.update(drivers)
    .set({
      status: 'inactive',
      isDeleted: true,
      currentVehicleId: null,
      currentUnitId: null,
      updatedAt: new Date(),
    })
    .where(eq(drivers.id, driver.id));
  
  const unitsWithDriver = await db
    .select()
    .from(units)
    .where(and(
      eq(units.organizationId, organizationId),
      or(
        eq(units.currentDriverId, driver.id),
        eq(units.secondDriverId, driver.id)
      )
    ));
  
  for (const unit of unitsWithDriver) {
    const updates: any = { updatedAt: new Date() };
    
    if (unit.currentDriverId === driver.id) {
      updates.currentDriverId = null;
    }
    if (unit.secondDriverId === driver.id) {
      updates.secondDriverId = null;
    }
    
    if (updates.currentDriverId === null && !unit.secondDriverId) {
      updates.status = 'not_available';
    }
    
    await db.update(units)
      .set(updates)
      .where(eq(units.id, unit.id));
  }
  
  return { code: driverCode, status: 'rejected', reason, affectedUnits: unitsWithDriver.length };
}

async function rejectOwner(params: any, organizationId: number): Promise<any> {
  const { code, id, reason } = params;
  
  const ownerCode = code || (id ? String(id) : null);
  
  if (!ownerCode) {
    throw { code: ERRORS.INVALID_PARAMS, message: 'code (or id) is required' };
  }
  
  const [owner] = await db
    .select()
    .from(owners)
    .where(and(
      eq(owners.crm2ExternalId, ownerCode),
      eq(owners.organizationId, organizationId)
    ))
    .limit(1);
  
  if (!owner) {
    throw { code: ERRORS.NOT_FOUND, message: `Owner with code ${ownerCode} not found` };
  }
  
  await db.update(owners)
    .set({
      isDeleted: true,
      updatedAt: new Date(),
    })
    .where(eq(owners.id, owner.id));
  
  const vehiclesWithOwner = await db
    .select()
    .from(vehicles)
    .where(and(
      eq(vehicles.organizationId, organizationId),
      eq(vehicles.ownerId, owner.id)
    ));
  
  for (const vehicle of vehiclesWithOwner) {
    await db.update(vehicles)
      .set({
        ownerId: null,
        updatedAt: new Date(),
      })
      .where(eq(vehicles.id, vehicle.id));
  }
  
  return { code: ownerCode, status: 'rejected', reason, affectedVehicles: vehiclesWithOwner.length };
}

async function getVehicle(params: any, organizationId: number): Promise<any> {
  const { code, id } = params;
  
  const vehicleCode = code || (id ? String(id) : null);
  
  if (!vehicleCode) {
    throw { code: ERRORS.INVALID_PARAMS, message: 'code (or id) is required' };
  }
  
  const [vehicle] = await db
    .select()
    .from(vehicles)
    .where(and(
      eq(vehicles.code, vehicleCode),
      eq(vehicles.organizationId, organizationId)
    ))
    .limit(1);
  
  if (!vehicle) {
    throw { code: ERRORS.NOT_FOUND, message: `Vehicle with code ${vehicleCode} not found` };
  }
  
  const [unit] = await db
    .select()
    .from(units)
    .where(and(
      eq(units.code, vehicleCode),
      eq(units.organizationId, organizationId)
    ))
    .limit(1);
  
  const driverCodes: string[] = [];
  if (unit?.currentDriverId) {
    const [d1] = await db
      .select({ code: drivers.code })
      .from(drivers)
      .where(eq(drivers.id, unit.currentDriverId))
      .limit(1);
    if (d1?.code) driverCodes.push(d1.code);
  }
  if (unit?.secondDriverId) {
    const [d2] = await db
      .select({ code: drivers.code })
      .from(drivers)
      .where(eq(drivers.id, unit.secondDriverId))
      .limit(1);
    if (d2?.code) driverCodes.push(d2.code);
  }
  
  return {
    code: vehicle.code,
    unitNumber: unit?.unitNumber,
    vin: vehicle.vin,
    vehicleType: vehicle.vehicleType,
    make: vehicle.make,
    model: vehicle.model,
    year: vehicle.year,
    size: vehicle.size,
    door: vehicle.door,
    payloadLbs: vehicle.payloadLbs,
    equipment: vehicle.equipment ? JSON.parse(vehicle.equipment) : [],
    isDockHigh: vehicle.isDockHigh,
    licensePlate: vehicle.licensePlate,
    licenseState: vehicle.licenseState,
    licenseExpiryDate: vehicle.licenseExpiryDate?.toISOString(),
    insuranceExpires: vehicle.insuranceExpires?.toISOString(),
    status: vehicle.status,
    drivers: driverCodes,
    vehicleInternalId: vehicle.id,
    unitInternalId: unit?.id,
  };
}

async function getVehiclesList(params: any, organizationId: number): Promise<any> {
  const vehicleList = await db
    .select()
    .from(vehicles)
    .where(and(
      eq(vehicles.organizationId, organizationId),
      eq(vehicles.source, 'crm2'),
      eq(vehicles.isDeleted, false)
    ));
  
  return vehicleList.map(vehicle => ({
    code: vehicle.code,
    vin: vehicle.vin,
    vehicleType: vehicle.vehicleType,
    make: vehicle.make,
    model: vehicle.model,
    status: vehicle.status,
    vehicleInternalId: vehicle.id,
  }));
}

// ===================== Method Router =====================

const methods: Record<string, (params: any, organizationId: number) => Promise<any>> = {
  createOwner,
  updateOwner,
  rejectOwner,
  getOwner,
  getOwnersList,
  createDriver,
  updateDriver,
  rejectDriver,
  getDriver,
  getDriversList,
  createVehicle,
  updateVehicle,
  rejectVehicle,
  getVehicle,
  getVehiclesList,
};

export async function handleCRM2JSONRPC(req: Request, res: Response): Promise<void> {
  let requestId: number | string = 0;
  
  try {
    const body: JSONRPCRequest = req.body;
    requestId = body.id || 0;
    
    if (!body.jsonrpc || body.jsonrpc !== '2.0' || !body.method) {
      res.json({
        jsonrpc: '2.0',
        error: { code: ERRORS.INVALID_REQUEST, message: 'Invalid JSON-RPC request' },
        id: requestId,
      } as JSONRPCResponse);
      return;
    }
    
    const organizationId = await authenticateRequest(req);
    
    if (!organizationId) {
      res.json({
        jsonrpc: '2.0',
        error: { code: ERRORS.UNAUTHORIZED, message: 'Invalid or missing authentication token' },
        id: requestId,
      } as JSONRPCResponse);
      return;
    }
    
    const method = methods[body.method];
    
    if (!method) {
      res.json({
        jsonrpc: '2.0',
        error: { code: ERRORS.METHOD_NOT_FOUND, message: `Method '${body.method}' not found` },
        id: requestId,
      } as JSONRPCResponse);
      return;
    }
    
    const result = await method(body.params || {}, organizationId);
    
    res.json({
      jsonrpc: '2.0',
      result,
      id: requestId,
    } as JSONRPCResponse);
    
  } catch (error: any) {
    console.error('[CRM2 JSONRPC] Error:', error);
    
    const errorCode = error.code || ERRORS.INTERNAL_ERROR;
    const errorMessage = error.message || 'Internal server error';
    
    res.json({
      jsonrpc: '2.0',
      error: { code: errorCode, message: errorMessage },
      id: requestId,
    } as JSONRPCResponse);
  }
}
