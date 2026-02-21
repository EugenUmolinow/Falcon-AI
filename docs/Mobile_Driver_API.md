# Falcon AI TMS - Mobile Driver API Documentation

**Version:** 1.0.0  
**Base URL:** `https://falcontms.ai/api/v1`  
**Last Updated:** January 2026

---

## Overview

This document describes the REST API for the Falcon AI TMS iOS Driver Mobile Application. The API provides endpoints for driver authentication, GPS location updates, bid/offer management, order tracking, document uploads, and messaging with dispatchers.

---

## Authentication

### Authentication Method

All endpoints (except `/auth/driver/login`) require Bearer Token authentication.

```
Authorization: Bearer <token>
```

The token is obtained from the login endpoint and should be stored securely in the iOS Keychain.

### Token Lifetime

Tokens do not expire automatically but may be invalidated by:
- Driver password change
- Admin revocation
- New login (generates new token)

---

## API Endpoints

### 1. Authentication

#### 1.1 Driver Login

**POST** `/auth/driver/login`

Authenticates a driver and returns an access token.

**Request Body:**
```json
{
  "email": "driver@example.com",
  "password": "securePassword123"
}
```

**Success Response (200):**
```json
{
  "driver": {
    "id": 42,
    "firstName": "John",
    "lastName": "Doe",
    "email": "driver@example.com",
    "phone": "+1234567890",
    "organizationId": 1,
    "currentUnitId": 5,
    "currentVehicleId": 12,
    "authToken": "a1b2c3d4e5f6..."
  },
  "token": "a1b2c3d4e5f6..."
}
```

**Error Responses:**
- `400` - Validation error (invalid email format)
- `401` - Invalid credentials

---

#### 1.2 Get Current Driver Info

**GET** `/auth/driver/me`

Returns the authenticated driver's profile information.

**Headers:**
```
Authorization: Bearer <token>
```

**Success Response (200):**
```json
{
  "driver": {
    "id": 42,
    "firstName": "John",
    "lastName": "Doe",
    "email": "driver@example.com",
    "phone": "+1234567890",
    "organizationId": 1,
    "currentUnitId": 5,
    "currentVehicleId": 12,
    "cdlNumber": "D1234567",
    "cdlState": "TX",
    "cdlExpiry": "2027-05-15"
  }
}
```

---

### 2. Configuration

#### 2.1 Get App Configuration

**GET** `/driver/config`

Returns configuration settings for the mobile app.

**Headers:**
```
Authorization: Bearer <token>
```

**Success Response (200):**
```json
{
  "config": {
    "gpsIntervalSeconds": 600,
    "gpsEnabled": true,
    "messagePollingIntervalSeconds": 30,
    "orderPollingIntervalSeconds": 60,
    "maxDocumentSizeMb": 10,
    "allowedDocumentTypes": ["image/jpeg", "image/png", "application/pdf"],
    "version": "1.0.0"
  },
  "driver": {
    "id": 42,
    "firstName": "John",
    "lastName": "Doe",
    "currentUnitId": 5,
    "currentVehicleId": 12,
    "organizationId": 1
  }
}
```

**iOS Implementation Notes:**
- `gpsIntervalSeconds`: Use this value for `CLLocationManager` update interval (600 = 10 minutes)
- `messagePollingIntervalSeconds`: Polling interval for new messages (30 seconds)
- `orderPollingIntervalSeconds`: Polling interval for order updates (60 seconds)
- `maxDocumentSizeMb`: Maximum file size for uploads (10 MB)
- `allowedDocumentTypes`: Accepted MIME types for document uploads

---

### 3. GPS Location

#### 3.1 Update Driver Location

**POST** `/driver/location`

Updates the driver's current GPS location. This updates the vehicle position and all active orders.

**Headers:**
```
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "lat": 32.7767,
  "lng": -96.7970,
  "location": "Dallas, TX",
  "speedMph": 65,
  "headingDegrees": 180
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| lat | number | Yes | Latitude (-90 to 90) |
| lng | number | Yes | Longitude (-180 to 180) |
| location | string | No | Human-readable location name |
| speedMph | number | No | Current speed in miles per hour |
| headingDegrees | number | No | Heading in degrees (0-360) |

**Success Response (200):**
```json
{
  "message": "Location updated successfully",
  "vehicle": {
    "id": 12,
    "lat": 32.7767,
    "lng": -96.7970
  },
  "activeOrders": [
    {
      "id": 101,
      "orderNumber": "ORD-2026-0001",
      "distanceLeft": 245.5
    }
  ],
  "ordersUpdated": 1
}
```

**Error Responses:**
- `400` - Driver has no assigned vehicle
- `400` - Validation error (invalid coordinates)
- `404` - Assigned vehicle not found

**iOS Implementation Notes:**
- Use `CLLocationManager` with `desiredAccuracy: kCLLocationAccuracyBest`
- Call this endpoint every `gpsIntervalSeconds` (from config)
- Background location updates require `UIBackgroundModes: location`
- Battery optimization: Reduce accuracy when battery is low

---

### 4. Bids/Offers Management

#### 4.1 Get Driver's Bids (Recommended)

**GET** `/driver/bids`

Returns all bids assigned to the authenticated driver with structured offer details.

**Headers:**
```
Authorization: Bearer <token>
```

**Query Parameters (optional):**
| Parameter | Type | Description |
|-----------|------|-------------|
| `status` | string | Filter by status: `pending`, `accepted`, `rejected`, `won`, `lost` |

**Success Response (200):**
```json
{
  "bids": [
    {
      "id": 24495,
      "status": "pending",
      "driverStatus": "pending",
      "price": 1500.00,
      "driverPayment": 1350.00,
      "createdAt": "2026-01-20T10:00:00Z",
      "updatedAt": "2026-01-20T10:00:00Z",
      "offer": {
        "id": 250686,
        "pickupCity": "San Antonio",
        "pickupState": "TX",
        "pickupZip": "78201",
        "deliveryCity": "Mesquite",
        "deliveryState": "TX",
        "deliveryZip": "75149",
        "pickupDate": "2026-01-21",
        "deliveryDate": "2026-01-21",
        "weight": 2500,
        "pieces": 1,
        "vehicleType": "sprinter",
        "distance": 280,
        "brokerCompany": "ABC Logistics",
        "brokerEmail": "dispatch@abclogistics.com",
        "brokerPhone": "+1-555-123-4567",
        "specialInstructions": "Liftgate required, call 30min before arrival"
      }
    }
  ],
  "count": 1
}
```

**Bid Status Values:**
| status | driverStatus | Description |
|--------|--------------|-------------|
| `pending` | `pending` | Awaiting driver decision |
| `pending` | `accepted` | Driver accepted, waiting for broker |
| `pending` | `rejected` | Driver rejected the bid |
| `won` | `accepted` | Bid won, order created |
| `lost` | any | Bid was not selected |

**iOS Implementation Notes:**
- Use this endpoint for bid list screen
- Filter by `status=pending` for actionable items
- Offer details are embedded - no additional API calls needed
- `driverPayment` shows the amount driver will receive

---

#### 4.1.1 Get Driver's Bids (Legacy)

**GET** `/driver/offers`

Returns all bids assigned to the authenticated driver.

**Headers:**
```
Authorization: Bearer <token>
```

**Success Response (200):**
```json
{
  "offers": [
    {
      "id": 501,
      "offerId": 1001,
      "status": "pending_driver",
      "driverStatus": "pending",
      "brokerStatus": "pending",
      "driverPrice": 1500.00,
      "dispatcherMargin": 150.00,
      "notes": "Urgent delivery",
      "createdAt": "2026-01-07T10:00:00Z",
      "offer": {
        "id": 1001,
        "vehicleType": "sprinter",
        "pickupCity": "Dallas",
        "pickupState": "TX",
        "pickupZip": "75201",
        "deliveryCity": "Houston",
        "deliveryState": "TX",
        "deliveryZip": "77001",
        "distanceMiles": 240,
        "weight": 2500,
        "pickupDate": "2026-01-08",
        "pickupTime": "08:00",
        "deliveryDate": "2026-01-08",
        "deliveryTime": "14:00",
        "commodity": "Auto Parts",
        "specialRequirements": "Liftgate required"
      }
    }
  ],
  "count": 1
}
```

**Bid Status Values:**
| driverStatus | Description |
|--------------|-------------|
| `pending` | Awaiting driver decision |
| `accepted` | Driver accepted the bid |
| `rejected` | Driver rejected the bid |

---

#### 4.2 Accept Bid

**POST** `/driver/offers/:id/accept`

Accepts a bid assigned to the driver.

**Headers:**
```
Authorization: Bearer <token>
```

**URL Parameters:**
- `id` - Bid ID (integer)

**Success Response (200) - Order Created:**
```json
{
  "message": "Bid accepted and order created successfully",
  "bid": {
    "id": 501,
    "driverStatus": "accepted",
    "brokerStatus": "confirmed"
  },
  "order": {
    "id": 101,
    "orderNumber": "ORD-2026-0001",
    "status": "assigned"
  }
}
```

**Success Response (200) - Waiting for Broker:**
```json
{
  "message": "Bid accepted successfully. Waiting for broker confirmation.",
  "bid": {
    "id": 501,
    "driverStatus": "accepted",
    "brokerStatus": "pending"
  }
}
```

**Error Responses:**
- `400` - Bid already accepted/rejected
- `403` - Bid not assigned to this driver
- `404` - Bid not found

---

#### 4.3 Reject Bid

**POST** `/driver/offers/:id/reject`

Rejects a bid assigned to the driver.

**Headers:**
```
Authorization: Bearer <token>
```

**URL Parameters:**
- `id` - Bid ID (integer)

**Success Response (200):**
```json
{
  "message": "Bid rejected successfully",
  "bid": {
    "id": 501,
    "driverStatus": "rejected"
  }
}
```

**Error Responses:**
- `400` - Bid already rejected/accepted
- `403` - Bid not assigned to this driver
- `404` - Bid not found

---

### 5. Orders Management

#### 5.1 Get Driver's Orders

**GET** `/driver/orders`

Returns all active orders assigned to the authenticated driver.

**Headers:**
```
Authorization: Bearer <token>
```

**Success Response (200):**
```json
{
  "orders": [
    {
      "id": 101,
      "orderNumber": "ORD-2026-0001",
      "status": "in_transit",
      "pickupCity": "Dallas",
      "pickupState": "TX",
      "pickupAddress": "123 Main St",
      "pickupZip": "75201",
      "pickupLat": 32.7767,
      "pickupLng": -96.7970,
      "pickupDate": "2026-01-08",
      "pickupTime": "08:00",
      "deliveryCity": "Houston",
      "deliveryState": "TX",
      "deliveryAddress": "456 Oak Ave",
      "deliveryZip": "77001",
      "deliveryLat": 29.7604,
      "deliveryLng": -95.3698,
      "deliveryDate": "2026-01-08",
      "deliveryTime": "14:00",
      "commodity": "Auto Parts",
      "weight": 2500,
      "distanceMiles": 240,
      "driverPrice": 1500.00,
      "specialRequirements": "Liftgate required",
      "brokerCompany": "ABC Logistics",
      "brokerPhone": "+1-555-123-4567",
      "currentLat": 31.5000,
      "currentLng": -96.0000,
      "distanceLeftMiles": 120.5
    }
  ],
  "count": 1
}
```

**Order Status Values:**
| Status | Description |
|--------|-------------|
| `assigned` | Order assigned, not yet started |
| `in_progress` | Driver en route to pickup |
| `picked_up` | Cargo picked up |
| `in_transit` | Driving to delivery |
| `delivered` | Delivery completed |

---

#### 5.2 Update Order Status

**PATCH** `/driver/orders/:id/status`

Updates the status of an order.

**Headers:**
```
Authorization: Bearer <token>
```

**URL Parameters:**
- `id` - Order ID (integer)

**Request Body:**
```json
{
  "status": "picked_up"
}
```

**Allowed Status Values:**
- `in_progress` - Started driving to pickup
- `picked_up` - Cargo loaded
- `in_transit` - Driving to delivery
- `delivered` - Delivery completed

**Success Response (200):**
```json
{
  "message": "Order status updated successfully",
  "order": {
    "id": 101,
    "orderNumber": "ORD-2026-0001",
    "status": "picked_up"
  },
  "oldStatus": "in_progress",
  "newStatus": "picked_up"
}
```

**Error Responses:**
- `400` - Invalid status value
- `403` - Not assigned to this order
- `404` - Order not found

---

### 6. Document Management

#### 6.1 Upload Document

**POST** `/driver/orders/:orderId/documents`

Uploads a document (photo/PDF) to an order.

**Headers:**
```
Authorization: Bearer <token>
Content-Type: multipart/form-data
```

**URL Parameters:**
- `orderId` - Order ID (integer)

**Form Data:**
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| file | File | Yes | Document file (JPEG, PNG, PDF) |
| documentType | string | Yes | Type of document |
| notes | string | No | Additional notes |

**Document Types:**
- `bill_of_lading` - Bill of Lading
- `proof_of_delivery` - Proof of Delivery (POD)
- `cargo_photo` - Photo of cargo
- `damage_report` - Damage documentation
- `signature` - Signature capture

**Success Response (201):**
```json
{
  "message": "Document uploaded successfully",
  "document": {
    "id": 201,
    "orderId": 101,
    "documentType": "proof_of_delivery",
    "fileName": "pod_photo.jpg",
    "fileSize": 1048576,
    "mimeType": "image/jpeg",
    "status": "pending",
    "uploadedAt": "2026-01-08T14:30:00Z"
  }
}
```

**Error Responses:**
- `400` - No file uploaded / Invalid document type
- `403` - Not assigned to this order
- `404` - Order not found

**iOS Implementation Notes:**
- Maximum file size: 10 MB (from config)
- Compress images before upload using `UIGraphicsImageRenderer`
- Use `URLSession` with background configuration for reliability
- Implement retry logic for failed uploads

---

#### 6.2 Get Order Documents

**GET** `/driver/orders/:orderId/documents`

Returns all documents for an order.

**Headers:**
```
Authorization: Bearer <token>
```

**URL Parameters:**
- `orderId` - Order ID (integer)

**Success Response (200):**
```json
{
  "documents": [
    {
      "id": 201,
      "orderId": 101,
      "documentType": "bill_of_lading",
      "fileName": "bol_scan.pdf",
      "fileSize": 524288,
      "mimeType": "application/pdf",
      "status": "approved",
      "notes": "Signed by receiver",
      "uploadedBy": 42,
      "uploadedByType": "driver",
      "uploadedAt": "2026-01-08T08:30:00Z"
    }
  ],
  "count": 1
}
```

---

#### 6.3 Download Document

**GET** `/driver/documents/:documentId`

Downloads a document file.

**Headers:**
```
Authorization: Bearer <token>
```

**URL Parameters:**
- `documentId` - Document ID (integer)

**Success Response (200):**
- Returns binary file data
- Headers include `Content-Type`, `Content-Length`, `Content-Disposition`

**Error Responses:**
- `403` - Not authorized to access this document
- `404` - Document not found

---

### 7. Messaging

#### 7.1 Get All Messages

**GET** `/driver/messages`

Returns all messages for the driver (both sent and received).

**Headers:**
```
Authorization: Bearer <token>
```

**Success Response (200):**
```json
{
  "messages": [
    {
      "id": 301,
      "driverId": 42,
      "dispatcherId": 5,
      "senderType": "dispatcher",
      "senderId": 5,
      "message": "Please confirm pickup time",
      "orderId": 101,
      "bidId": null,
      "isRead": false,
      "createdAt": "2026-01-08T09:00:00Z"
    },
    {
      "id": 302,
      "driverId": 42,
      "dispatcherId": null,
      "senderType": "driver",
      "senderId": 42,
      "message": "Confirmed for 8 AM",
      "orderId": 101,
      "bidId": null,
      "isRead": true,
      "createdAt": "2026-01-08T09:05:00Z"
    }
  ],
  "count": 2
}
```

---

#### 7.2 Send Message

**POST** `/driver/messages`

Sends a message to the dispatcher.

**Headers:**
```
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "message": "Arrived at pickup location",
  "orderId": 101,
  "bidId": null
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| message | string | Yes | Message text (1-2000 chars) |
| orderId | number | No | Related order ID |
| bidId | number | No | Related bid ID |

**Success Response (201):**
```json
{
  "message": {
    "id": 303,
    "driverId": 42,
    "dispatcherId": null,
    "senderType": "driver",
    "senderId": 42,
    "message": "Arrived at pickup location",
    "orderId": 101,
    "bidId": null,
    "isRead": false,
    "createdAt": "2026-01-08T10:00:00Z"
  },
  "success": true
}
```

---

#### 7.3 Get Unread Count

**GET** `/driver/messages/unread-count`

Returns the count of unread messages.

**Headers:**
```
Authorization: Bearer <token>
```

**Success Response (200):**
```json
{
  "unreadCount": 3
}
```

**iOS Implementation Notes:**
- Use this for badge count on app icon
- Poll every `messagePollingIntervalSeconds` (from config)

---

#### 7.4 Mark Message as Read

**PUT** `/driver/messages/:id/read`

Marks a specific message as read.

**Headers:**
```
Authorization: Bearer <token>
```

**URL Parameters:**
- `id` - Message ID (integer)

**Success Response (200):**
```json
{
  "success": true
}
```

**Error Responses:**
- `400` - Invalid message ID
- `404` - Message not found

---

## Error Response Format

All errors follow this format:

```json
{
  "error": "Error message description",
  "details": [...]  // Optional, for validation errors
}
```

**Common HTTP Status Codes:**
| Code | Description |
|------|-------------|
| 200 | Success |
| 201 | Created |
| 400 | Bad Request (validation error) |
| 401 | Unauthorized (invalid/missing token) |
| 403 | Forbidden (no permission) |
| 404 | Not Found |
| 500 | Internal Server Error |

---

## iOS Implementation Recommendations

### 1. Network Layer

```swift
// Example using URLSession
class APIClient {
    static let shared = APIClient()
    private let baseURL = "https://falcontms.ai/api/v1"
    
    func request<T: Decodable>(
        endpoint: String,
        method: String = "GET",
        body: Data? = nil
    ) async throws -> T {
        var request = URLRequest(url: URL(string: "\(baseURL)\(endpoint)")!)
        request.httpMethod = method
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        
        if let token = KeychainHelper.getToken() {
            request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        }
        
        request.httpBody = body
        
        let (data, response) = try await URLSession.shared.data(for: request)
        
        guard let httpResponse = response as? HTTPURLResponse else {
            throw APIError.invalidResponse
        }
        
        switch httpResponse.statusCode {
        case 200...299:
            return try JSONDecoder().decode(T.self, from: data)
        case 401:
            throw APIError.unauthorized
        case 403:
            throw APIError.forbidden
        case 404:
            throw APIError.notFound
        default:
            throw APIError.serverError(httpResponse.statusCode)
        }
    }
}
```

### 2. Background Location Updates

```swift
class LocationManager: NSObject, CLLocationManagerDelegate {
    private let locationManager = CLLocationManager()
    private var gpsIntervalSeconds: TimeInterval = 600 // Default: 10 minutes
    
    func startTracking() {
        locationManager.delegate = self
        locationManager.desiredAccuracy = kCLLocationAccuracyBest
        locationManager.allowsBackgroundLocationUpdates = true
        locationManager.pausesLocationUpdatesAutomatically = false
        locationManager.requestAlwaysAuthorization()
        locationManager.startUpdatingLocation()
    }
    
    func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
        guard let location = locations.last else { return }
        
        // Send to server
        Task {
            try await APIClient.shared.updateLocation(
                lat: location.coordinate.latitude,
                lng: location.coordinate.longitude,
                speedMph: location.speed * 2.237, // m/s to mph
                headingDegrees: location.course
            )
        }
    }
}
```

### 3. Document Upload with Progress

```swift
func uploadDocument(
    orderId: Int,
    image: UIImage,
    documentType: String,
    progress: @escaping (Double) -> Void
) async throws -> Document {
    // Compress image
    guard let imageData = image.jpegData(compressionQuality: 0.7) else {
        throw APIError.invalidData
    }
    
    // Check size limit (10 MB)
    guard imageData.count <= 10 * 1024 * 1024 else {
        throw APIError.fileTooLarge
    }
    
    // Create multipart form data
    let boundary = UUID().uuidString
    var body = Data()
    
    // Add file
    body.append("--\(boundary)\r\n")
    body.append("Content-Disposition: form-data; name=\"file\"; filename=\"document.jpg\"\r\n")
    body.append("Content-Type: image/jpeg\r\n\r\n")
    body.append(imageData)
    body.append("\r\n")
    
    // Add document type
    body.append("--\(boundary)\r\n")
    body.append("Content-Disposition: form-data; name=\"documentType\"\r\n\r\n")
    body.append("\(documentType)\r\n")
    body.append("--\(boundary)--\r\n")
    
    // Upload with progress tracking
    // ... URLSession delegate methods for progress
}
```

### 4. Push Notifications (Recommended)

While the API supports polling, push notifications are recommended for:
- New bid assignments
- Message notifications
- Order status changes by dispatcher

Contact the backend team for APNs integration details.

---

## Changelog

### Version 1.0.0 (January 2026)
- Initial release
- Authentication endpoints
- GPS location updates
- Bid/Offer management
- Order tracking
- Document uploads
- Driver-Dispatcher messaging
- App configuration endpoint
