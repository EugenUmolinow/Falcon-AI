# CRM2 HR Platform Integration Guide

## Overview

This document describes the JSONRPC API for integrating CRM2 HR Platform with Falcon TMS. The API enables synchronization of fleet management data including owners, drivers, and vehicles.

**Base URL:** `https://falcontmc.ai`

## API Endpoint

```
POST https://falcontmc.ai/jsonrpc/crm2
```

## Authentication

All requests must include a Bearer token in the Authorization header:

```
Authorization: Bearer <token>
```

### Getting an API Token

API tokens are generated per organization:

```bash
POST https://falcontmc.ai/api/organizations/{organizationId}/crm2-token
```

Response:
```json
{
  "success": true,
  "token": "KrnjCDA3RtKUNVUJ4aAIc-ipsUg_2cSApwGv47zXOpc",
  "message": "CRM2 API token generated successfully"
}
```

**Token Format**: Base64URL encoded, 32 bytes (43 characters)

### Token Management

| Endpoint | Method | Description |
|----------|--------|-------------|
| `https://falcontmc.ai/api/organizations/{id}/crm2-token` | POST | Generate new token |
| `https://falcontmc.ai/api/organizations/{id}/crm2-token` | GET | Check token status |
| `https://falcontmc.ai/api/organizations/{id}/crm2-token` | DELETE | Revoke token |

---

## JSONRPC Request Format

```json
{
  "jsonrpc": "2.0",
  "method": "methodName",
  "params": { ... },
  "id": 1
}
```

## JSONRPC Response Format

**Success:**
```json
{
  "jsonrpc": "2.0",
  "result": { ... },
  "id": 1
}
```

**Error:**
```json
{
  "jsonrpc": "2.0",
  "error": {
    "code": -32001,
    "message": "Error description"
  },
  "id": 1
}
```

## Error Codes

| Code | Name | Description |
|------|------|-------------|
| -32700 | PARSE_ERROR | Invalid JSON |
| -32600 | INVALID_REQUEST | Invalid JSONRPC request |
| -32601 | METHOD_NOT_FOUND | Method not found |
| -32602 | INVALID_PARAMS | Invalid parameters |
| -32603 | INTERNAL_ERROR | Internal server error |
| -32001 | UNAUTHORIZED | Invalid or missing token |
| -32004 | NOT_FOUND | Resource not found |
| -32009 | CONFLICT | Resource already exists |

---

## Entity Mapping

| CRM2 Entity | TMS Entity | Notes |
|-------------|------------|-------|
| Owner | Owner | Creates new record in `owners` table (vehicle proprietors) |
| Driver | Driver | Creates new record with `source='crm2'` |
| Vehicle | Vehicle + Unit | Creates both records, links them. Can be linked to Owner via `ownerId` |

### Data Isolation Rules

- **source='crm2'**: Records are read-only in TMS UI, managed by CRM2
- **source='manual'**: Records are invisible to CRM2 API, managed by TMS

### Owner-Vehicle Relationship

Owners represent vehicle proprietors (business entities that own vehicles). Each vehicle can be linked to an owner via the `ownerId` field in `createVehicle` or `updateVehicle` methods.

---

## Available Methods

### Owner Methods

Owners are vehicle proprietors - business entities that own vehicles in the fleet. Each owner is stored as a separate record in the `owners` table and can be linked to multiple vehicles.

#### createOwner

Creates a new owner (vehicle proprietor) record.

**Parameters:**
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| id | integer | Yes | External CRM2 ID (used as `crm2ExternalId`) |
| name | string | No | Company name |
| abbreviation | string | No | Owner abbreviation for code generation (e.g., "SLT") |
| firstName | string | No | Owner first name |
| lastName | string | No | Owner last name |
| email | string | No | Email address |
| address | string | No | Street address |
| city | string | No | City |
| state | string | No | State (2-letter code) |
| zip | string | No | ZIP code |
| phones | string[] | No | Array of phone numbers |
| taxpayerId | string | No | Tax ID / EIN |

**Example:**
```json
{
  "jsonrpc": "2.0",
  "method": "createOwner",
  "params": {
    "id": 100,
    "name": "Salt Lake Trucking LLC",
    "abbreviation": "SLT",
    "firstName": "John",
    "lastName": "Smith",
    "email": "john@slt.com",
    "phones": ["+1-555-123-4567"],
    "city": "Salt Lake City",
    "state": "UT",
    "taxpayerId": "12-3456789"
  },
  "id": 1
}
```

**Response:**
```json
{
  "jsonrpc": "2.0",
  "result": { 
    "id": 100, 
    "abbreviation": "SLT", 
    "internalId": 5,
    "status": "created" 
  },
  "id": 1
}
```

> **Note:** The `abbreviation` is used by CRM2 to generate unique entity codes (e.g., `SLT-00200` for drivers, `SLT-00300` for vehicles). CRM2 is the source of truth for abbreviations.

> **Note:** The `internalId` is the TMS database ID of the created owner. Use this value as `ownerId` when creating/updating vehicles.

---

#### updateOwner

Updates an existing owner record.

**Parameters:** Same as createOwner (only `id` is required)

**Example - Update owner data:**
```json
{
  "jsonrpc": "2.0",
  "method": "updateOwner",
  "params": {
    "id": 100,
    "abbreviation": "SLT",
    "email": "contact@slt.com"
  },
  "id": 1
}
```

**Response:**
```json
{
  "jsonrpc": "2.0",
  "result": { 
    "id": 100, 
    "abbreviation": "SLT", 
    "internalId": 5,
    "status": "updated" 
  },
  "id": 1
}
```

---

#### getOwner

Retrieves owner data by external ID.

**Parameters:**
| Field | Type | Required |
|-------|------|----------|
| id | integer | Yes |

**Response:**
```json
{
  "jsonrpc": "2.0",
  "result": {
    "id": 100,
    "name": "Salt Lake Trucking LLC",
    "abbreviation": "SLT",
    "firstName": "John",
    "lastName": "Smith",
    "email": "john@slt.com",
    "address": null,
    "city": "Salt Lake City",
    "state": "UT",
    "zip": null,
    "phones": ["+1-555-123-4567"],
    "taxpayerId": "12-3456789",
    "internalId": 5
  },
  "id": 1
}
```

---

#### getOwnersList

Retrieves all CRM2-created owners for the organization.

**Parameters:** None

**Response:**
```json
{
  "jsonrpc": "2.0",
  "result": [
    {
      "id": 100,
      "name": "Salt Lake Trucking LLC",
      "abbreviation": "SLT",
      "firstName": "John",
      "lastName": "Smith",
      "email": "john@slt.com",
      "city": "Salt Lake City",
      "state": "UT",
      "internalId": 5
    }
  ],
  "id": 1
}
```

---

### Driver Methods

#### createDriver

Creates a new driver record with `source='crm2'`.

**Parameters:**
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| code | string | Yes* | Human-readable identifier (e.g., "SLT-00001") |
| id | integer | No | Legacy external CRM2 ID (deprecated, use `code`) |
| firstName | string | Yes | First name |
| lastName | string | Yes | Last name |
| phones | string[] | No | Array of phone numbers |
| email | string | No | Email address |
| gender | string | No | Gender |
| hiredAt | string | No | Hire date (ISO 8601) |
| address | string | No | Street address |
| city | string | No | City |
| state | string | No | State (2-letter code) |
| zip | string | No | ZIP code |
| cdlNumber | string | No | CDL number |
| cdlState | string | No | CDL state (2-letter) |
| cdlExpiry | string | No | CDL expiry (ISO 8601) |

*Either `code` or `id` must be provided. `code` is preferred; if both are provided, `code` takes precedence.

**Example:**
```json
{
  "jsonrpc": "2.0",
  "method": "createDriver",
  "params": {
    "code": "SLT-00200",
    "firstName": "Mike",
    "lastName": "Johnson",
    "phones": ["+1-555-987-6543"],
    "email": "mike@example.com",
    "cdlNumber": "D1234567",
    "cdlState": "IL"
  },
  "id": 1
}
```

**Response:**
```json
{
  "jsonrpc": "2.0",
  "result": {
    "code": "SLT-00200",
    "internalId": 533,
    "status": "created"
  },
  "id": 1
}
```

---

#### updateDriver

Updates an existing CRM2 driver.

**Parameters:** Same as createDriver (only `code` or `id` required)

Additional parameter:
| Field | Type | Description |
|-------|------|-------------|
| status | string | Driver status: available, on_trip, off_duty, out_of_service |

---

#### getDriver / getDriversList

Similar to owner methods. Uses `code` for lookups.

---

### Vehicle Methods

#### createVehicle

Creates a new vehicle AND unit record. The unit is automatically linked to the vehicle.

**Parameters:**
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| code | string | Yes* | Human-readable identifier (e.g., "SLT-00001") |
| id | integer | No | Legacy external CRM2 ID (deprecated, use `code`) |
| vin | string | Yes | Vehicle Identification Number |
| vehicleType | string | Yes | Type: cargo_van, small_straight, large_straight, box_truck, etc. |
| ownerId | integer | No | External CRM2 ID of the owner (links vehicle to owner) |
| unitNumber | string | No | Fleet unit number (defaults to `code` if not provided) |
| make | string | No | Manufacturer |
| model | string | No | Model name |
| year | integer | No | Model year |
| size | string | No | Cargo dimensions (e.g., "630x110x130") |
| door | string | No | Door dimensions (e.g., "160x52") |
| payloadLbs | integer | No | Max payload in pounds |
| equipment | string[] | No | Equipment list: ["Straps", "Blankets"] |
| isDockHigh | boolean | No | Has dock-high capability |
| licensePlate | string | No | License plate number |
| licenseState | string | No | License state (2-letter) |
| licenseExpiryDate | string | No | License expiry (ISO 8601) |
| insuranceExpires | string | No | Insurance expiry (ISO 8601) |
| status | string | No | Status: available, busy, out_of_service |
| drivers | string[] | No | Array of driver codes (max 2 for team drivers) |

*Either `code` or `id` must be provided. `code` is preferred; if both are provided, `code` takes precedence.

> **Note:** The `ownerId` should be the external CRM2 ID of a previously created owner (the `id` field from `createOwner`). The system will look up the owner by `crm2ExternalId` and link the vehicle to it.

**Example:**
```json
{
  "jsonrpc": "2.0",
  "method": "createVehicle",
  "params": {
    "code": "SLT-00300",
    "vin": "1HGBH41JXMN109186",
    "vehicleType": "cargo_van",
    "ownerId": 100,
    "make": "Ram",
    "model": "Promaster 3500",
    "year": 2023,
    "unitNumber": "VAN-001",
    "payloadLbs": 4500,
    "equipment": ["Straps", "Blankets", "Pallet Jack"],
    "drivers": ["SLT-00200"]
  },
  "id": 1
}
```

**Response:**
```json
{
  "jsonrpc": "2.0",
  "result": {
    "code": "SLT-00300",
    "vehicleInternalId": 1783,
    "unitInternalId": 545,
    "unitNumber": "VAN-001",
    "status": "created"
  },
  "id": 1
}
```

---

#### Team Driver Support

The `drivers` array supports up to 2 driver codes:
- `drivers[0]` -> Primary driver (`currentDriverId`)
- `drivers[1]` -> Second driver (`secondDriverId`) for team operations

**Example:**
```json
{
  "method": "updateVehicle",
  "params": {
    "code": "SLT-00300",
    "drivers": ["SLT-00200", "SLT-00201"]
  }
}
```

---

#### updateVehicle

Updates vehicle and linked unit data.

**Parameters:** Same as createVehicle (only `code` or `id` required)

---

#### rejectVehicle

Marks a vehicle as retired (soft delete).

**Parameters:**
| Field | Type | Required |
|-------|------|----------|
| code | string | Yes* |
| id | integer | No |
| reason | string | No |

*Either `code` or `id` must be provided.

**Response:**
```json
{
  "jsonrpc": "2.0",
  "result": {
    "code": "SLT-00300",
    "status": "rejected",
    "reason": "Sold"
  },
  "id": 1
}
```

---

#### getVehicle

Retrieves vehicle data including linked drivers.

**Response:**
```json
{
  "jsonrpc": "2.0",
  "result": {
    "code": "SLT-00300",
    "unitNumber": "VAN-001",
    "vin": "1HGBH41JXMN109186",
    "vehicleType": "cargo_van",
    "make": "Ram",
    "model": "Promaster 3500",
    "year": 2023,
    "size": null,
    "door": null,
    "payloadLbs": 4500,
    "equipment": ["Straps", "Blankets", "Pallet Jack"],
    "isDockHigh": false,
    "licensePlate": null,
    "licenseState": null,
    "status": "available",
    "drivers": ["SLT-00200"],
    "vehicleInternalId": 1783,
    "unitInternalId": 545
  },
  "id": 1
}
```

---

#### getVehiclesList

Lists all CRM2 vehicles for the organization. Returns `code` as identifier.

---

## Complete Integration Example

```javascript
const BASE_URL = 'https://falcontmc.ai';
const token = 'YOUR_API_TOKEN';

// 1. Create Owner (vehicle proprietor)
const ownerResponse = await fetch(`${BASE_URL}/jsonrpc/crm2`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify({
    jsonrpc: '2.0',
    method: 'createOwner',
    params: { 
      id: 1, 
      name: 'Fleet Company LLC',
      abbreviation: 'FLC',
      taxpayerId: '12-3456789'
    },
    id: 1
  })
});
// Response: { "id": 1, "abbreviation": "FLC", "internalId": 5, "status": "created" }

// 2. Create Driver
await fetch(`${BASE_URL}/jsonrpc/crm2`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
  body: JSON.stringify({
    jsonrpc: '2.0',
    method: 'createDriver',
    params: { code: 'FLC-00101', firstName: 'John', lastName: 'Doe' },
    id: 2
  })
});

// 3. Create Vehicle with Owner and Driver Assignment
await fetch(`${BASE_URL}/jsonrpc/crm2`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
  body: JSON.stringify({
    jsonrpc: '2.0',
    method: 'createVehicle',
    params: {
      code: 'FLC-00201',
      vin: 'ABC123456789',
      vehicleType: 'cargo_van',
      ownerId: 1,  // Links vehicle to owner with CRM2 id=1
      drivers: ['FLC-00101']
    },
    id: 3
  })
});
```

---

## Notes

1. **One-way sync**: Data flows FROM CRM2 TO TMS. TMS does not push changes back to CRM2.

2. **Read-only in TMS**: Records with `source='crm2'` display an "HR" badge in the TMS UI and cannot be edited or deleted through the TMS interface.

3. **Internal IDs**: All responses include `internalId` (for drivers) or `vehicleInternalId`/`unitInternalId` (for vehicles) which are the TMS database IDs.

4. **Phone numbers**: First phone in the `phones` array becomes the primary phone field.

5. **Unit numbers**: If not provided in createVehicle, auto-generated as `CRM2-{id}`.

---

## Support

For API issues, contact your TMS administrator.
