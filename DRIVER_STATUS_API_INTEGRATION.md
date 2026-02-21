# Driver Status Update API - Integration Guide

## 📋 Overview
Новый эндпоинт позволяет водителю обновлять статус заказа напрямую из мобильного приложения. Статус сохраняется в БД (единый источник истины), автоматически записывается в историю изменений и отправляет WebSocket уведомление диспетчеру.

---

## 🔌 API Endpoint

### **PATCH** `/api/v1/driver/orders/:id/status`

**Требуется авторизация:** `Bearer Token` в заголовке

#### Request:
```typescript
// Headers
{
  "Authorization": "Bearer YOUR_AUTH_TOKEN",
  "Content-Type": "application/json"
}

// Body
{
  "status": "picked_up" // или "in_progress" | "in_transit" | "delivered"
}
```

#### Response (Success - 200):
```json
{
  "message": "Order status updated successfully",
  "order": { /* полный объект заказа с обновленным статусом */ },
  "oldStatus": "new",
  "newStatus": "picked_up"
}
```

#### Response (Error - 400):
```json
{
  "error": "Validation error. Valid statuses: in_progress, picked_up, in_transit, delivered"
}
```

#### Response (Error - 403):
```json
{
  "error": "You are not assigned to this order"
}
```

#### Response (Error - 404):
```json
{
  "error": "Order not found"
}
```

---

## 📱 Frontend Integration

### 1. TypeScript Types

```typescript
// types/order.ts
export type OrderStatus = 'new' | 'in_progress' | 'picked_up' | 'in_transit' | 'delivered';

export interface Order {
  id: number;
  orderNumber: string;
  status: OrderStatus;
  pickupAddress: string;
  deliveryAddress: string;
  // ... другие поля
}

export interface UpdateStatusResponse {
  message: string;
  order: Order;
  oldStatus: OrderStatus;
  newStatus: OrderStatus;
}
```

### 2. API Service

```typescript
// services/api.ts
import axios from 'axios';

const API_BASE_URL = 'https://your-backend-url.com/api/v1';

// Создайте axios instance с токеном
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Добавьте interceptor для автоматической подстановки токена
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('driverAuthToken'); // или из вашего state management
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Функция обновления статуса
export const updateOrderStatus = async (
  orderId: number,
  newStatus: OrderStatus
): Promise<UpdateStatusResponse> => {
  try {
    const response = await apiClient.patch(`/driver/orders/${orderId}/status`, {
      status: newStatus,
    });
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      throw new Error(error.response?.data?.error || 'Failed to update status');
    }
    throw error;
  }
};

// Функция получения списка заказов (для polling)
export const getDriverOrders = async (): Promise<{ orders: Order[], count: number }> => {
  const response = await apiClient.get('/driver/orders');
  return response.data;
};
```

### 3. React Component Example

```tsx
// components/OrderStatusUpdater.tsx
import React, { useState } from 'react';
import { updateOrderStatus } from '../services/api';
import type { Order, OrderStatus } from '../types/order';

interface Props {
  order: Order;
  onStatusUpdated: (updatedOrder: Order) => void;
}

const OrderStatusUpdater: React.FC<Props> = ({ order, onStatusUpdated }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleStatusChange = async (newStatus: OrderStatus) => {
    try {
      setLoading(true);
      setError(null);

      const result = await updateOrderStatus(order.id, newStatus);
      
      console.log('Status updated:', result.oldStatus, '→', result.newStatus);
      
      // Обновите local state
      onStatusUpdated(result.order);
      
      // Опционально: показать toast/notification
      alert(`Status updated to: ${result.newStatus}`);
      
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update status';
      setError(errorMessage);
      console.error('Status update error:', err);
    } finally {
      setLoading(false);
    }
  };

  // Определите доступные статусы в зависимости от текущего
  const getAvailableStatuses = (): OrderStatus[] => {
    switch (order.status) {
      case 'new':
        return ['in_progress'];
      case 'in_progress':
        return ['picked_up'];
      case 'picked_up':
        return ['in_transit'];
      case 'in_transit':
        return ['delivered'];
      default:
        return [];
    }
  };

  const availableStatuses = getAvailableStatuses();

  return (
    <div className="status-updater">
      <h3>Current Status: {order.status}</h3>
      
      {error && <div className="error">{error}</div>}
      
      <div className="status-buttons">
        {availableStatuses.map((status) => (
          <button
            key={status}
            onClick={() => handleStatusChange(status)}
            disabled={loading}
            className="status-button"
          >
            {loading ? 'Updating...' : `Mark as ${status.replace('_', ' ')}`}
          </button>
        ))}
      </div>
    </div>
  );
};

export default OrderStatusUpdater;
```

### 4. Polling для получения актуальных статусов

```typescript
// hooks/useOrderPolling.ts
import { useEffect, useState } from 'react';
import { getDriverOrders } from '../services/api';
import type { Order } from '../types/order';

export const useOrderPolling = (intervalMs: number = 10000) => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isActive = true;

    const fetchOrders = async () => {
      try {
        const result = await getDriverOrders();
        if (isActive) {
          setOrders(result.orders);
          setError(null);
        }
      } catch (err) {
        if (isActive) {
          setError(err instanceof Error ? err.message : 'Failed to fetch orders');
        }
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    };

    // Первая загрузка
    fetchOrders();

    // Polling каждые N секунд
    const intervalId = setInterval(fetchOrdens, intervalMs);

    return () => {
      isActive = false;
      clearInterval(intervalId);
    };
  }, [intervalMs]);

  return { orders, loading, error };
};

// Использование в компоненте:
// const { orders, loading, error } = useOrderPolling(10000); // polling каждые 10 сек
```

### 5. React Native Example

```tsx
// screens/OrderDetailsScreen.tsx
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';

const OrderDetailsScreen = ({ order, onStatusUpdated }) => {
  const [loading, setLoading] = useState(false);

  const handleStatusUpdate = async (newStatus) => {
    try {
      setLoading(true);
      
      const response = await fetch(
        `https://your-backend-url.com/api/v1/driver/orders/${order.id}/status`,
        {
          method: 'PATCH',
          headers: {
            'Authorization': `Bearer ${authToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ status: newStatus }),
        }
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to update status');
      }

      const result = await response.json();
      onStatusUpdated(result.order);
      
      Alert.alert('Success', `Status updated to: ${result.newStatus}`);
      
    } catch (error) {
      Alert.alert('Error', error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Order #{order.orderNumber}</Text>
      <Text>Current Status: {order.status}</Text>

      {order.status === 'new' && (
        <TouchableOpacity
          style={styles.button}
          onPress={() => handleStatusUpdate('in_progress')}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text style={styles.buttonText}>Start Trip</Text>
          )}
        </TouchableOpacity>
      )}

      {order.status === 'in_progress' && (
        <TouchableOpacity
          style={styles.button}
          onPress={() => handleStatusUpdate('picked_up')}
          disabled={loading}
        >
          <Text style={styles.buttonText}>Cargo Picked Up</Text>
        </TouchableOpacity>
      )}

      {order.status === 'picked_up' && (
        <TouchableOpacity
          style={styles.button}
          onPress={() => handleStatusUpdate('in_transit')}
          disabled={loading}
        >
          <Text style={styles.buttonText}>In Transit</Text>
        </TouchableOpacity>
      )}

      {order.status === 'in_transit' && (
        <TouchableOpacity
          style={styles.button}
          onPress={() => handleStatusUpdate('delivered')}
          disabled={loading}
        >
          <Text style={styles.buttonText}>Mark as Delivered</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  button: {
    backgroundColor: '#007AFF',
    padding: 15,
    borderRadius: 8,
    marginTop: 10,
    alignItems: 'center',
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});
```

---

## 🔄 Status Flow (Рекомендуемая последовательность)

```
new → in_progress → picked_up → in_transit → delivered
```

**Описание статусов:**
- `new` - Новый заказ, назначен водителю
- `in_progress` - Водитель начал выполнение (едет на погрузку)
- `picked_up` - Груз загружен
- `in_transit` - В пути к месту доставки
- `delivered` - Груз доставлен

---

## ✅ Автоматические действия сервера

При вызове PATCH `/driver/orders/:id/status`:

1. ✅ **Валидация** - проверяет, что заказ принадлежит водителю
2. ✅ **Обновление БД** - статус сохраняется в `orders` таблице (single source of truth)
3. ✅ **History logging** - автоматически создается запись в `order_history`:
   ```json
   {
     "orderId": 123,
     "userId": null,
     "action": "status_updated",
     "fieldName": "status",
     "oldValue": "new",
     "newValue": "in_progress",
     "description": "Driver Zafar Safarov changed status from \"new\" to \"in_progress\""
   }
   ```
4. ✅ **WebSocket event** - диспетчер получает уведомление в реальном времени:
   ```json
   {
     "type": "order_status_changed",
     "data": {
       "orderId": 123,
       "orderNumber": "ORD-18079",
       "oldStatus": "new",
       "newStatus": "in_progress",
       "driverId": 8,
       "driverName": "Zafar Safarov",
       "updatedBy": "driver"
     }
   }
   ```

---

## 🔐 Security

- ✅ Требуется Bearer Token аутентификация
- ✅ Водитель может обновлять только СВОИ заказы (проверка `assignedDriverId`)
- ✅ Валидация статусов через Zod schema
- ✅ Диспетчер может переопределить статус через web-интерфейс (приоритет у диспетчера)

---

## 🧪 Testing

### Пример curl запроса:
```bash
curl -X PATCH https://your-backend-url.com/api/v1/driver/orders/9/status \
  -H "Authorization: Bearer YOUR_AUTH_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"status": "in_progress"}'
```

### Ожидаемый ответ:
```json
{
  "message": "Order status updated successfully",
  "order": { /* ... */ },
  "oldStatus": "new",
  "newStatus": "in_progress"
}
```

---

## 📊 Data Flow Diagram

```
┌─────────────────┐
│ Mobile App      │
│ (Driver)        │
└────────┬────────┘
         │ PATCH /driver/orders/:id/status
         │ { status: "picked_up" }
         ▼
┌─────────────────────────────────────┐
│ Backend API                         │
│ 1. Validate driver owns order       │
│ 2. Update status in DB              │
│ 3. Create order_history entry       │
│ 4. Broadcast WebSocket event        │
└────────┬────────────────────────────┘
         │
         ├──────────────┬─────────────┐
         ▼              ▼             ▼
   ┌─────────┐   ┌──────────┐  ┌──────────────┐
   │ Database│   │ History  │  │ WebSocket    │
   │ (orders)│   │ (audit)  │  │ (real-time)  │
   └─────────┘   └──────────┘  └──────┬───────┘
                                       │
                                       ▼
                              ┌─────────────────┐
                              │ Dispatcher UI   │
                              │ (gets notified) │
                              └─────────────────┘
```

---

## 🎯 Best Practices

1. **Polling interval**: Рекомендуется 10-30 секунд для GET `/driver/orders`
2. **Error handling**: Всегда показывайте пользователю понятные сообщения об ошибках
3. **Loading states**: Блокируйте кнопки во время запроса
4. **Optimistic UI**: Можно обновлять UI до получения ответа, но откатывать при ошибке
5. **Token refresh**: Храните токен безопасно и обновляйте при истечении

---

## 🆘 Troubleshooting

**401 Unauthorized:**
- Проверьте, что токен передан в заголовке `Authorization: Bearer TOKEN`
- Проверьте, что токен актуален (не истек)

**403 Forbidden:**
- Заказ не назначен этому водителю
- Проверьте `assignedDriverId` в заказе

**400 Bad Request:**
- Неправильный формат статуса
- Разрешенные статусы: `in_progress`, `picked_up`, `in_transit`, `delivered`

---

## 📞 Support

При возникновении проблем проверьте:
1. Логи сервера: `[Driver Status Update]`
2. Network tab в DevTools
3. Response body с детальным описанием ошибки

---
---

# Document Management API - Integration Guide

## 📋 Overview
Эндпоинты для загрузки, просмотра и скачивания документов к заказу водителем. Водитель может загружать BOL (накладные), POD (подтверждения доставки), фото груза, акты повреждений и подписи получателей. Все файлы хранятся в Google Cloud Storage через Replit Object Storage.

---

## 🔌 API Endpoints

### 1. **POST** `/api/v1/driver/orders/:orderId/documents`
Загрузка документа к заказу

**Требуется авторизация:** `Bearer Token` в заголовке

#### Request:
```typescript
// Headers
{
  "Authorization": "Bearer YOUR_AUTH_TOKEN",
  "Content-Type": "multipart/form-data"
}

// FormData Body
{
  file: File, // JPEG, PNG или PDF (макс. 10MB)
  documentType: "bill_of_lading" | "proof_of_delivery" | "cargo_photo" | "damage_report" | "signature",
  notes: "Optional notes about the document" // необязательное поле
}
```

#### Response (Success - 201):
```json
{
  "message": "Document uploaded successfully",
  "document": {
    "id": 456,
    "orderId": 123,
    "documentType": "bill_of_lading",
    "fileName": "bol_photo.jpg",
    "fileSize": 2048576,
    "mimeType": "image/jpeg",
    "status": "pending",
    "uploadedAt": "2025-01-15T10:30:00Z"
  }
}
```

#### Response (Error - 400):
```json
{
  "error": "No file uploaded"
}
// или
{
  "error": "Validation error. Valid document types: bill_of_lading, proof_of_delivery, cargo_photo, damage_report, signature"
}
```

#### Response (Error - 403):
```json
{
  "error": "You are not assigned to this order"
}
```

---

### 2. **GET** `/api/v1/driver/orders/:orderId/documents`
Получить список всех документов заказа

**Требуется авторизация:** `Bearer Token` в заголовке

#### Request:
```typescript
// Headers
{
  "Authorization": "Bearer YOUR_AUTH_TOKEN"
}
```

#### Response (Success - 200):
```json
{
  "documents": [
    {
      "id": 456,
      "orderId": 123,
      "documentType": "bill_of_lading",
      "fileName": "bol_photo.jpg",
      "fileSize": 2048576,
      "mimeType": "image/jpeg",
      "status": "pending",
      "notes": "Signed by John Doe",
      "uploadedBy": 8,
      "uploadedByType": "driver",
      "uploadedAt": "2025-01-15T10:30:00Z"
    },
    {
      "id": 457,
      "orderId": 123,
      "documentType": "cargo_photo",
      "fileName": "cargo_loaded.jpg",
      "fileSize": 1536000,
      "mimeType": "image/jpeg",
      "status": "approved",
      "notes": null,
      "uploadedBy": 8,
      "uploadedByType": "driver",
      "uploadedAt": "2025-01-15T11:00:00Z"
    }
  ],
  "count": 2
}
```

---

### 3. **GET** `/api/v1/driver/documents/:documentId`
Скачать документ

**Требуется авторизация:** `Bearer Token` в заголовке

#### Request:
```typescript
// Headers
{
  "Authorization": "Bearer YOUR_AUTH_TOKEN"
}
```

#### Response (Success - 200):
```
Content-Type: image/jpeg (или application/pdf, image/png)
Content-Length: 2048576
Content-Disposition: attachment; filename="bol_photo.jpg"

[Binary file data]
```

#### Response (Error - 403):
```json
{
  "error": "You don't have permission to access this document"
}
```

#### Response (Error - 404):
```json
{
  "error": "Document not found"
}
```

---

## 📱 Frontend Integration

### 1. TypeScript Types

```typescript
// types/document.ts
export type DocumentType = 
  | 'bill_of_lading'    // BOL - накладная
  | 'proof_of_delivery'  // POD - подтверждение доставки
  | 'cargo_photo'        // Фото груза
  | 'damage_report'      // Акт повреждений
  | 'signature';         // Подпись получателя

export interface OrderDocument {
  id: number;
  orderId: number;
  documentType: DocumentType;
  fileName: string;
  fileSize: number;
  mimeType: string;
  status: 'pending' | 'approved' | 'rejected';
  notes: string | null;
  uploadedBy: number;
  uploadedByType: 'driver' | 'dispatcher';
  uploadedAt: string;
}

export interface UploadDocumentResponse {
  message: string;
  document: OrderDocument;
}
```

### 2. API Service

```typescript
// services/documentApi.ts
import axios from 'axios';

const API_BASE_URL = 'https://your-backend-url.com/api/v1';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
});

// Interceptor для токена
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('driverAuthToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Загрузка документа
export const uploadDocument = async (
  orderId: number,
  file: File,
  documentType: DocumentType,
  notes?: string
): Promise<UploadDocumentResponse> => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('documentType', documentType);
  if (notes) {
    formData.append('notes', notes);
  }

  const response = await apiClient.post(
    `/driver/orders/${orderId}/documents`,
    formData,
    {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    }
  );
  
  return response.data;
};

// Получить список документов
export const getOrderDocuments = async (
  orderId: number
): Promise<{ documents: OrderDocument[]; count: number }> => {
  const response = await apiClient.get(`/driver/orders/${orderId}/documents`);
  return response.data;
};

// Скачать документ
export const downloadDocument = async (documentId: number): Promise<Blob> => {
  const response = await apiClient.get(`/driver/documents/${documentId}`, {
    responseType: 'blob',
  });
  return response.data;
};

// Helper для открытия документа в новой вкладке
export const openDocument = (documentId: number, token: string) => {
  const url = `${API_BASE_URL}/driver/documents/${documentId}`;
  window.open(url, '_blank');
};
```

### 3. React Component Example

```tsx
// components/DocumentUploader.tsx
import React, { useState } from 'react';
import { uploadDocument } from '../services/documentApi';
import type { DocumentType } from '../types/document';

interface Props {
  orderId: number;
  onUploadComplete: () => void;
}

const DocumentUploader: React.FC<Props> = ({ orderId, onUploadComplete }) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [documentType, setDocumentType] = useState<DocumentType>('bill_of_lading');
  const [notes, setNotes] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      
      // Validate file size (10MB max)
      if (file.size > 10 * 1024 * 1024) {
        setError('File size must be less than 10MB');
        return;
      }
      
      // Validate file type
      const allowedTypes = ['image/jpeg', 'image/png', 'application/pdf'];
      if (!allowedTypes.includes(file.type)) {
        setError('Only JPEG, PNG, and PDF files are allowed');
        return;
      }
      
      setSelectedFile(file);
      setError(null);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      setError('Please select a file');
      return;
    }

    try {
      setUploading(true);
      setError(null);

      await uploadDocument(orderId, selectedFile, documentType, notes);
      
      // Reset form
      setSelectedFile(null);
      setNotes('');
      setError(null);
      
      // Notify parent component
      onUploadComplete();
      
      alert('Document uploaded successfully!');
      
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to upload document';
      setError(errorMessage);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="document-uploader">
      <h3>Upload Document</h3>
      
      {error && <div className="error">{error}</div>}
      
      <div className="form-group">
        <label>Document Type:</label>
        <select
          value={documentType}
          onChange={(e) => setDocumentType(e.target.value as DocumentType)}
          disabled={uploading}
        >
          <option value="bill_of_lading">Bill of Lading (BOL)</option>
          <option value="proof_of_delivery">Proof of Delivery (POD)</option>
          <option value="cargo_photo">Cargo Photo</option>
          <option value="damage_report">Damage Report</option>
          <option value="signature">Signature</option>
        </select>
      </div>

      <div className="form-group">
        <label>File (JPEG, PNG, PDF, max 10MB):</label>
        <input
          type="file"
          accept="image/jpeg,image/png,application/pdf"
          onChange={handleFileChange}
          disabled={uploading}
        />
        {selectedFile && <p>Selected: {selectedFile.name}</p>}
      </div>

      <div className="form-group">
        <label>Notes (optional):</label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Add any notes about this document..."
          disabled={uploading}
        />
      </div>

      <button
        onClick={handleUpload}
        disabled={!selectedFile || uploading}
        className="upload-button"
      >
        {uploading ? 'Uploading...' : 'Upload Document'}
      </button>
    </div>
  );
};

export default DocumentUploader;
```

### 4. Document List Component

```tsx
// components/DocumentList.tsx
import React, { useEffect, useState } from 'react';
import { getOrderDocuments, downloadDocument } from '../services/documentApi';
import type { OrderDocument } from '../types/document';

interface Props {
  orderId: number;
}

const DocumentList: React.FC<Props> = ({ orderId }) => {
  const [documents, setDocuments] = useState<OrderDocument[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDocuments();
  }, [orderId]);

  const loadDocuments = async () => {
    try {
      const result = await getOrderDocuments(orderId);
      setDocuments(result.documents);
    } catch (err) {
      console.error('Failed to load documents:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async (documentId: number, fileName: string) => {
    try {
      const blob = await downloadDocument(documentId);
      
      // Create download link
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
    } catch (err) {
      alert('Failed to download document');
    }
  };

  if (loading) return <div>Loading documents...</div>;

  return (
    <div className="document-list">
      <h3>Documents ({documents.length})</h3>
      
      {documents.length === 0 ? (
        <p>No documents uploaded yet.</p>
      ) : (
        <ul>
          {documents.map((doc) => (
            <li key={doc.id} className="document-item">
              <div className="doc-info">
                <strong>{doc.documentType.replace('_', ' ')}</strong>
                <span>{doc.fileName}</span>
                <span>{(doc.fileSize / 1024 / 1024).toFixed(2)} MB</span>
                <span className={`status-${doc.status}`}>{doc.status}</span>
              </div>
              <button onClick={() => handleDownload(doc.id, doc.fileName)}>
                Download
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default DocumentList;
```

### 5. React Native Example

```tsx
// screens/DocumentUploadScreen.tsx
import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import DocumentPicker from 'react-native-document-picker';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';

const DocumentUploadScreen = ({ orderId, authToken }) => {
  const [uploading, setUploading] = useState(false);
  const [documentType, setDocumentType] = useState('bill_of_lading');

  const uploadDocument = async (fileUri, fileName, fileType) => {
    try {
      setUploading(true);

      const formData = new FormData();
      formData.append('file', {
        uri: fileUri,
        name: fileName,
        type: fileType,
      });
      formData.append('documentType', documentType);

      const response = await fetch(
        `https://your-backend-url.com/api/v1/driver/orders/${orderId}/documents`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${authToken}`,
            'Content-Type': 'multipart/form-data',
          },
          body: formData,
        }
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Upload failed');
      }

      const result = await response.json();
      Alert.alert('Success', 'Document uploaded successfully!');
      
    } catch (error) {
      Alert.alert('Error', error.message);
    } finally {
      setUploading(false);
    }
  };

  const takePhoto = async () => {
    try {
      const result = await launchCamera({
        mediaType: 'photo',
        quality: 0.8,
      });

      if (result.assets && result.assets[0]) {
        const { uri, fileName, type } = result.assets[0];
        await uploadDocument(uri, fileName, type);
      }
    } catch (err) {
      Alert.alert('Error', 'Failed to take photo');
    }
  };

  const pickDocument = async () => {
    try {
      const result = await DocumentPicker.pickSingle({
        type: [DocumentPicker.types.images, DocumentPicker.types.pdf],
      });

      await uploadDocument(result.uri, result.name, result.type);
    } catch (err) {
      if (!DocumentPicker.isCancel(err)) {
        Alert.alert('Error', 'Failed to pick document');
      }
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Upload {documentType.replace('_', ' ')}</Text>

      <TouchableOpacity
        style={styles.button}
        onPress={takePhoto}
        disabled={uploading}
      >
        {uploading ? (
          <ActivityIndicator color="white" />
        ) : (
          <Text style={styles.buttonText}>📷 Take Photo</Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.button, styles.secondaryButton]}
        onPress={pickDocument}
        disabled={uploading}
      >
        <Text style={styles.buttonText}>📁 Choose File</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  button: {
    backgroundColor: '#007AFF',
    padding: 15,
    borderRadius: 8,
    marginTop: 10,
    alignItems: 'center',
  },
  secondaryButton: {
    backgroundColor: '#5AC8FA',
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});
```

---

## 📦 File Storage

**Физическое хранение:**
- Google Cloud Storage (GCS) через Replit Object Storage
- Путь: `driver-order-documents/{orderId}/{timestamp}_{randomId}_{filename}`
- Пример: `driver-order-documents/123/1736937000000_abc12345_bol.jpg`

**Поддерживаемые форматы:**
- JPEG/JPG (image/jpeg)
- PNG (image/png)
- PDF (application/pdf)

**Ограничения:**
- Максимальный размер файла: 10 MB
- Только указанные форматы

---

## 🔄 Document Types

```typescript
type DocumentType = 
  | 'bill_of_lading'    // BOL - накладная (при pickup)
  | 'proof_of_delivery'  // POD - подтверждение доставки (при delivery)
  | 'cargo_photo'        // Фото груза (любой момент)
  | 'damage_report'      // Акт повреждений (при обнаружении)
  | 'signature';         // Подпись получателя (при delivery)
```

**Типичный workflow:**
1. **At Pickup** → водитель загружает `bill_of_lading` и `cargo_photo`
2. **During Transit** → при необходимости `damage_report`
3. **At Delivery** → водитель загружает `proof_of_delivery` и `signature`

---

## ✅ Автоматические действия сервера

При загрузке документа:

1. ✅ **Валидация** - проверяет формат файла, размер, права доступа
2. ✅ **Object Storage** - сохраняет файл в Google Cloud Storage
3. ✅ **Database record** - создается запись в `order_documents`:
   ```json
   {
     "orderId": 123,
     "documentType": "bill_of_lading",
     "fileName": "bol.jpg",
     "fileUrl": "driver-order-documents/123/1736937000000_abc_bol.jpg",
     "uploadedBy": 8,
     "uploadedByType": "driver",
     "status": "pending"
   }
   ```
4. ✅ **WebSocket event** - диспетчер получает уведомление:
   ```json
   {
     "type": "document_uploaded",
     "data": {
       "orderId": 123,
       "documentId": 456,
       "documentType": "bill_of_lading",
       "fileName": "bol.jpg",
       "driverId": 8,
       "driverName": "Zafar Safarov"
     }
   }
   ```

---

## 🔐 Security

- ✅ Bearer Token authentication обязательна
- ✅ Водитель может загружать документы только к СВОИМ заказам
- ✅ Водитель может скачивать только документы своих заказов
- ✅ Валидация типов файлов и размера
- ✅ Файлы хранятся в приватной директории `.private/`

---

## 🧪 Testing

### Пример curl для загрузки:
```bash
curl -X POST https://your-backend-url.com/api/v1/driver/orders/123/documents \
  -H "Authorization: Bearer YOUR_AUTH_TOKEN" \
  -F "file=@/path/to/bol.jpg" \
  -F "documentType=bill_of_lading" \
  -F "notes=Signed by John Doe"
```

### Пример curl для списка документов:
```bash
curl -X GET https://your-backend-url.com/api/v1/driver/orders/123/documents \
  -H "Authorization: Bearer YOUR_AUTH_TOKEN"
```

### Пример curl для скачивания:
```bash
curl -X GET https://your-backend-url.com/api/v1/driver/documents/456 \
  -H "Authorization: Bearer YOUR_AUTH_TOKEN" \
  --output downloaded_file.jpg
```

---

## 🎯 Best Practices

1. **Image compression**: Сжимайте фото перед загрузкой для экономии трафика
2. **Progress indicators**: Показывайте progress bar при загрузке
3. **Thumbnails**: Для списка документов используйте превью
4. **Caching**: Кешируйте список документов локально
5. **Offline support**: Сохраняйте документы локально если нет интернета, загружайте позже
6. **File naming**: Давайте понятные имена файлам (например: `BOL_OrderXYZ_2025-01-15.jpg`)

---

## 📊 Data Flow Diagram

```
┌─────────────────┐
│ Mobile App      │
│ (Driver)        │
└────────┬────────┘
         │ POST /driver/orders/:id/documents
         │ FormData: file + documentType
         ▼
┌─────────────────────────────────────┐
│ Mobile Driver API                   │
│ - multer.single('file')             │
│ - verifyDriverToken                 │
│ - validate orderId belongs to driver│
└────────┬────────────────────────────┘
         │
         ├─────────────────┬──────────────┐
         ▼                 ▼              ▼
   ┌──────────┐      ┌──────────┐  ┌───────────┐
   │ Object   │      │ Database │  │ WebSocket │
   │ Storage  │      │ (order_  │  │ (notify   │
   │ (Google  │      │documents)│  │dispatcher)│
   │ Cloud)   │      │          │  │           │
   └──────────┘      └──────────┘  └───────────┘
```

---

## 🆘 Troubleshooting

**413 Payload Too Large:**
- Файл превышает 10MB
- Сожмите изображение или разделите PDF

**415 Unsupported Media Type:**
- Неподдерживаемый формат файла
- Используйте только JPEG, PNG или PDF

**401 Unauthorized:**
- Неверный или отсутствующий токен
- Проверьте заголовок `Authorization`

**403 Forbidden:**
- Заказ не принадлежит этому водителю
- Проверьте `assignedDriverId`

**400 Bad Request:**
- Неверный `documentType`
- Файл не предоставлен
