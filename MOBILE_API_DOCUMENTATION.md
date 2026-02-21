# 📱 Falcon TMS - Mobile Driver API Documentation

## 🌐 Base URL
```
https://falcontmc.ai
```

## 🔐 Authentication
All protected endpoints require Bearer token authentication.

**Header format:**
```
Authorization: Bearer {token}
```

The token is received after successful login.

---

## 📋 Available Endpoints

### 1️⃣ Driver Login
Authenticate driver and receive access token.

**Endpoint:** `POST /api/v1/auth/driver/login`

**Request Body:**
```json
{
  "email": "driver@example.com",
  "password": "password123"
}
```

**Success Response (200):**
```json
{
  "driver": {
    "id": 1,
    "firstName": "John",
    "lastName": "Smith",
    "email": "driver@example.com",
    "phone": "+15551234567",
    "status": "active",
    "carrierId": 1,
    "currentVehicleId": 5,
    "licenseNumber": "DL123456",
    "licenseState": "CA",
    "licenseClass": "CDL-A"
  },
  "token": "abc123def456..." 
}
```

**Error Response (401):**
```json
{
  "error": "Invalid credentials"
}
```

---

### 2️⃣ Get Current Driver Profile
Retrieve authenticated driver's profile information.

**Endpoint:** `GET /api/v1/auth/driver/me`

**Headers:**
```
Authorization: Bearer {token}
```

**Success Response (200):**
```json
{
  "driver": {
    "id": 1,
    "firstName": "John",
    "lastName": "Smith",
    "email": "driver@example.com",
    "phone": "+15551234567",
    "status": "active",
    "carrierId": 1,
    "currentVehicleId": 5
  }
}
```

**Error Response (401):**
```json
{
  "error": "Missing or invalid authorization header"
}
```

---

### 3️⃣ Update Driver GPS Location
Send real-time GPS coordinates to update vehicle location on dispatcher map.

**Endpoint:** `POST /api/v1/driver/location`

**Headers:**
```
Authorization: Bearer {token}
```

**Request Body:**
```json
{
  "lat": 41.8781,
  "lng": -87.6298,
  "location": "Chicago, IL",
  "speedMph": 65,
  "headingDegrees": 90
}
```

**Field Descriptions:**
- `lat` (required): Latitude (-90 to 90)
- `lng` (required): Longitude (-180 to 180)
- `location` (optional): Human-readable location name
- `speedMph` (optional): Current speed in miles per hour
- `headingDegrees` (optional): Heading direction (0-360)

**Success Response (200):**
```json
{
  "message": "Location updated successfully",
  "vehicle": {
    "id": 5,
    "lat": 41.8781,
    "lng": -87.6298
  }
}
```

**Error Responses:**

*No assigned vehicle (400):*
```json
{
  "error": "Driver has no assigned vehicle"
}
```

*Invalid token (401):*
```json
{
  "error": "Invalid or expired token"
}
```

*Validation error (400):*
```json
{
  "error": "Validation error",
  "details": [...]
}
```

---

### 4️⃣ Get Assigned Bids (Offers)
Retrieve all freight offers (bids) that have been assigned to the driver.

**Endpoint:** `GET /api/v1/driver/offers`

**Headers:**
```
Authorization: Bearer {token}
```

**Success Response (200):**
```json
{
  "offers": [
    {
      "id": 15,
      "offerId": 42,
      "userId": 1,
      "carrierId": 3,
      "price": 2500,
      "brokerPrice": 2800,
      "driverPrice": 2200,
      "margin": 600,
      "marginPercent": 21.43,
      "assignedDriverId": 5,
      "assignedVehicleId": 8,
      "driverStatus": "pending",
      "brokerStatus": "pending",
      "equipmentType": "Dry Van",
      "notes": "Standard freight, no special requirements",
      "createdAt": "2025-11-03T10:30:00Z",
      "offer": {
        "id": 42,
        "pickupCity": "Los Angeles",
        "pickupState": "CA",
        "deliveryCity": "Phoenix",
        "deliveryState": "AZ",
        "cargoDescription": "Electronics - 40 pallets",
        "cargoWeight": 32000,
        "distanceMiles": 372,
        "pickupDate": "2025-11-05T08:00:00Z",
        "deliveryDate": "2025-11-05T18:00:00Z"
      }
    }
  ],
  "count": 1
}
```

**Field Descriptions:**
- `offers`: Array of bid objects with enriched offer details
- `driverStatus`: Current driver response (`pending`, `accepted`, `rejected`)
- `brokerStatus`: Current broker response (`pending`, `confirmed`, `declined`)
- `offer`: Full offer details including pickup/delivery information

**Error Response (401):**
```json
{
  "error": "Invalid or expired token"
}
```

---

### 5️⃣ Accept Bid
Accept a freight offer that has been assigned to the driver. If both driver and broker confirm, an order is automatically created.

**Endpoint:** `POST /api/v1/driver/offers/:id/accept`

**Headers:**
```
Authorization: Bearer {token}
```

**URL Parameters:**
- `id`: The bid ID to accept

**Success Response - Waiting for broker (200):**
```json
{
  "message": "Bid accepted successfully. Waiting for broker confirmation.",
  "bid": {
    "id": 15,
    "driverStatus": "accepted",
    "brokerStatus": "pending",
    "assignedDriverId": 5,
    "driverPrice": 2200
  }
}
```

**Success Response - Order created (200):**
```json
{
  "message": "Bid accepted and order created successfully",
  "bid": {
    "id": 15,
    "driverStatus": "accepted",
    "brokerStatus": "confirmed"
  },
  "order": {
    "id": 23,
    "status": "pending",
    "assignedDriverId": 5,
    "totalAmount": 2800
  }
}
```

**Error Responses:**

*Bid not found (404):*
```json
{
  "error": "Bid not found"
}
```

*Not assigned to driver (403):*
```json
{
  "error": "This bid is not assigned to you"
}
```

*Already accepted (400):*
```json
{
  "error": "Bid already accepted"
}
```

*Already rejected (400):*
```json
{
  "error": "Cannot accept a rejected bid"
}
```

---

### 6️⃣ Reject Bid
Reject a freight offer that has been assigned to the driver.

**Endpoint:** `POST /api/v1/driver/offers/:id/reject`

**Headers:**
```
Authorization: Bearer {token}
```

**URL Parameters:**
- `id`: The bid ID to reject

**Success Response (200):**
```json
{
  "message": "Bid rejected successfully",
  "bid": {
    "id": 15,
    "driverStatus": "rejected",
    "brokerStatus": "pending",
    "assignedDriverId": 5
  }
}
```

**Error Responses:**

*Bid not found (404):*
```json
{
  "error": "Bid not found"
}
```

*Not assigned to driver (403):*
```json
{
  "error": "This bid is not assigned to you"
}
```

*Already rejected (400):*
```json
{
  "error": "Bid already rejected"
}
```

*Already accepted (400):*
```json
{
  "error": "Cannot reject an accepted bid"
}
```

---

## 🔒 CORS Configuration

**Allowed Origin:** `https://falcon-drive.replit.app`

**Allowed Methods:** `GET, POST, PUT, DELETE, PATCH`

**Allowed Headers:** `Content-Type, Authorization`

**Credentials:** Enabled (required for Bearer tokens)

---

## 🧪 Testing Endpoints

### Using cURL:

**Login:**
```bash
curl -X POST https://falcontmc.ai/api/v1/auth/driver/login \
  -H "Content-Type: application/json" \
  -H "Origin: https://falcon-drive.replit.app" \
  -d '{"email":"driver@example.com","password":"password123"}'
```

**Get Profile:**
```bash
curl https://falcontmc.ai/api/v1/auth/driver/me \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -H "Origin: https://falcon-drive.replit.app"
```

**Update Location:**
```bash
curl -X POST https://falcontmc.ai/api/v1/driver/location \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -H "Origin: https://falcon-drive.replit.app" \
  -d '{"lat":41.8781,"lng":-87.6298,"location":"Chicago, IL"}'
```

**Get Assigned Bids:**
```bash
curl https://falcontmc.ai/api/v1/driver/offers \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -H "Origin: https://falcon-drive.replit.app"
```

**Accept Bid:**
```bash
curl -X POST https://falcontmc.ai/api/v1/driver/offers/15/accept \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -H "Origin: https://falcon-drive.replit.app"
```

**Reject Bid:**
```bash
curl -X POST https://falcontmc.ai/api/v1/driver/offers/15/reject \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -H "Origin: https://falcon-drive.replit.app"
```

---

## ⚠️ Important Notes

1. **HTTPS Only** - All requests must use HTTPS protocol
2. **Token Storage** - Store the authentication token securely on the device
3. **Token Persistence** - Tokens don't expire automatically but may be invalidated server-side
4. **Location Updates** - Driver must have an assigned vehicle to update location
5. **Error Handling** - Always check for 401 errors and prompt re-login if token is invalid

---

## 📞 Support

For technical issues or questions, contact the Falcon TMS development team.

**API Version:** 1.0  
**Last Updated:** November 3, 2025
