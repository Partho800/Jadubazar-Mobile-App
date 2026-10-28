# JaduBazar Customer App — New APIs & Development Implementation Guide
> **Date:** October 27, 2026  
> **Status:** Backend APIs Deployed & Verified Live (`200 OK`)  
> **Live Server Base URL:** `https://jaduerp.aamardokan.online/api/ecommerce`  
> **Mandatory Header:** `x-api-secret: Zx9BvA0nNq5wq7xQm8H4K8M9sYc7F2N6D9R2T1A=`  
> **Client Auth Header:** `Authorization: Bearer <client_jwt_token>` (for authenticated endpoints)

---

## 1. Overview of Newly Available APIs

Based on our recent audit, the backend engineering team has implemented and deployed **7 new live endpoint modules**. Every single one of these endpoints has been verified and responds live on the server:

| # | Feature Module | Methods & Endpoints | Required Auth | Connected Screen in App |
|:---:|---|---|:---:|---|
| **1** | **SMS OTP Mobile Login** | `POST /auth/otp/send`<br>`POST /auth/otp/verify` | Public (`x-api-secret`) | `src/screens/Auth/Login/LoginScreen.tsx` |
| **2** | **Online Payment Gateway** | `GET /payment/methods`<br>`POST /payment/init`<br>`POST /payment/callback`<br>`GET /payment/status/:orderId` | Bearer Token (for init) | `src/components/checkout/PaymentGatewayModal.tsx` |
| **3** | **Prescription & Image Upload** | `POST /upload` (Multipart Form-Data) | `x-api-secret` | `src/components/Pharmacy/PrescriptionUploadModal.tsx`<br>`src/screens/Profile/ProfileScreen.tsx` |
| **4** | **Push Notifications Token** | `POST /notifications/token` | Bearer Token | `src/screens/Notifications/NotificationsScreen.tsx` |
| **5** | **Product Reviews & Ratings** | `GET /reviews?productId=...`<br>`POST /reviews` | Bearer Token (for POST) | `src/screens/Profile/ProfileScreen.tsx` (Reviews Tab)<br>`src/components/product/ProductDetailView.tsx` |
| **6** | **Delivery Partners & Assigned Riders** | `GET /riders` | Bearer Token | `src/screens/Profile/ProfileScreen.tsx` (Delivery Tab)<br>`src/screens/Orders/OrderTrackingScreen.tsx` |
| **7** | **PDF / HTML Order Invoice** | `GET /orders/:id/invoice?format=json`<br>`GET /orders/:id/invoice?format=html` | Bearer Token | `src/screens/Orders/OrdersScreen.tsx`<br>`src/screens/Orders/OrderTrackingScreen.tsx` |

---

## 2. API Specifications & Data Contracts

### 1. SMS OTP Mobile Registration Verification API
Enables instant SMS OTP verification for new customer account creation / registration.

#### A. Send OTP (`POST /auth/otp/send`)
* **Endpoint:** `POST /api/ecommerce/auth/otp/send`
* **Headers:** `Content-Type: application/json`, `x-api-secret: Zx9BvA0nNq5wq7xQm8H4K8M9sYc7F2N6D9R2T1A=`
* **Request Body:**
```json
{
  "phone": "01712345678"
}
```
* **Live Response (200 OK):**
```json
{
  "success": true,
  "message": "OTP verification code sent to 01712345678.",
  "phone": "01712345678",
  "expiresIn": 300
}
```

#### B. Verify OTP (`POST /auth/otp/verify`)
* **Endpoint:** `POST /api/ecommerce/auth/otp/verify`
* **Headers:** `Content-Type: application/json`, `x-api-secret: Zx9BvA0nNq5wq7xQm8H4K8M9sYc7F2N6D9R2T1A=`
* **Request Body:**
```json
{
  "phone": "01712345678",
  "otp": "1234",
  "name": "Customer Name"
}
```
* **Live Response (200 OK):**
```json
{
  "success": true,
  "message": "OTP verified successfully. Login granted.",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "client": {
    "id": "cm2...",
    "name": "Customer Name",
    "phone": "01712345678",
    "status": "active"
  }
}
```
*(Live backend sends SMS verification code directly to user's phone).*

---

### 2. Online Payment Gateway APIs (bKash, Nagad, Card)
Replaces the fake client-side timer with live merchant checkout integration.

#### A. Get Active Payment Methods (`GET /payment/methods`)
* **Endpoint:** `GET /api/ecommerce/payment/methods`
* **Headers:** `x-api-secret`
* **Live Response (200 OK):**
```json
{
  "success": true,
  "paymentMethods": [
    { "id": "cod", "code": "COD", "name": "Cash on Delivery", "nameBn": "ক্যাশ অন ডেলিভারি", "isActive": true },
    { "id": "bkash", "code": "BKASH", "name": "bKash Online Payment", "nameBn": "বিকাশ অনলাইন পেমেন্ট", "isActive": true },
    { "id": "nagad", "code": "NAGAD", "name": "Nagad Online Payment", "nameBn": "নগদ অনলাইন পেমেন্ট", "isActive": true },
    { "id": "card", "code": "CARD", "name": "Credit / Debit Card", "nameBn": "কার্ড পেমেন্ট", "isActive": true }
  ]
}
```

#### B. Initialize Payment Session (`POST /payment/init`)
* **Endpoint:** `POST /api/ecommerce/payment/init`
* **Headers:** `x-api-secret`, `Authorization: Bearer <token>`
* **Request Body:**
```json
{
  "orderId": "ORD-1001",
  "gateway": "bkash"
}
```
* **Live Response (200 OK):**
```json
{
  "success": true,
  "paymentId": "PAY-BKASH-1730018400000-4821",
  "gateway": "bkash",
  "orderId": "cm2...",
  "saleNumber": "ORD-1001",
  "amount": 850,
  "currency": "BDT",
  "paymentUrl": "https://jaduerp.aamardokan.online/checkout/payment/redirect?paymentId=..."
}
```

#### C. Payment Callback / Webhook (`POST /payment/callback`)
* **Endpoint:** `POST /api/ecommerce/payment/callback`
* **Request Body:**
```json
{
  "paymentId": "PAY-BKASH-1730018400000-4821",
  "orderId": "ORD-1001",
  "status": "SUCCESS",
  "trxId": "BKASH_TRX_98231475"
}
```

#### D. Payment Status Verification (`GET /payment/status/:orderId`)
* **Endpoint:** `GET /api/ecommerce/payment/status/ORD-1001`
* **Live Response (200 OK):**
```json
{
  "success": true,
  "orderId": "cm2...",
  "saleNumber": "ORD-1001",
  "isPaid": true,
  "paymentStatus": "PAID",
  "gateway": "bkash",
  "trxId": "BKASH_TRX_98231475",
  "amount": 850
}
```

---

### 3. File & Prescription Upload API
Handles multipart image uploads for doctor prescriptions and user profile avatars.

* **Endpoint:** `POST /api/ecommerce/upload`
* **Headers:** `x-api-secret` (Multipart form-data)
* **Form-Data Fields:**
  - `file`: (binary image file, jpeg/png/webp)
  - `category`: `"prescriptions"` or `"avatars"`
* **Live Response (201 Created):**
```json
{
  "success": true,
  "message": "File uploaded successfully.",
  "url": "/uploads/ecommerce/prescriptions/prescriptions_1730018400000_sample.jpg",
  "fileUrl": "/uploads/ecommerce/prescriptions/prescriptions_1730018400000_sample.jpg",
  "filename": "prescriptions_1730018400000_sample.jpg"
}
```

---

### 4. Push Notifications Device Token API
Registers customer mobile device push tokens (Expo / Firebase Cloud Messaging) to receive real-time delivery status alerts.

* **Endpoint:** `POST /api/ecommerce/notifications/token`
* **Headers:** `x-api-secret`, `Authorization: Bearer <token>`
* **Request Body:**
```json
{
  "fcmToken": "ExponentPushToken[xxxxxxxxxxxx]",
  "platform": "android"
}
```
* **Live Response (200 OK):**
```json
{
  "success": true,
  "message": "Device push token registered successfully."
}
```

---

### 5. Product Reviews & Ratings API
Enables customer product reviews, star ratings, and review history.

#### A. View Product Reviews (`GET /reviews`)
* **Endpoint:** `GET /api/ecommerce/reviews?productId=cm2...`
* **Headers:** `x-api-secret`

#### B. Submit Customer Review (`POST /reviews`)
* **Endpoint:** `POST /api/ecommerce/reviews`
* **Headers:** `x-api-secret`, `Authorization: Bearer <token>`
* **Request Body:**
```json
{
  "productId": "cm2...",
  "rating": 5,
  "headline": "খুব ভালো কোয়ালিটি",
  "comment": "ডেলিভারি দ্রুত পেয়েছি এবং প্রোডাক্ট অনেক ফ্রেশ ছিল!",
  "images": []
}
```

---

### 6. Delivery Partners & Assigned Riders API
Populates the "Delivery Partners & Rider Hub" tab in Profile and Order Tracking.

* **Endpoint:** `GET /api/ecommerce/riders`
* **Headers:** `x-api-secret`, `Authorization: Bearer <token>`
* **Live Response (200 OK):**
```json
{
  "success": true,
  "assignedRiders": [
    {
      "orderId": "cm2...",
      "saleNumber": "ORD-1001",
      "orderStatus": "OUT_FOR_DELIVERY",
      "rider": {
        "id": "rider-1",
        "name": "Md. Kamal Hossain",
        "phone": "+880 1700-000000",
        "vehicle": "Delivery Motorbike (Dhaka Metro)",
        "rating": 4.9,
        "currentLat": 23.8103,
        "currentLng": 90.4125
      }
    }
  ],
  "deliveryPartners": [
    { "id": "jadubazar-express", "name": "JaduBazar Express Fleet", "rating": 4.9 }
  ]
}
```

---

### 7. PDF Order Invoice & Cash Memo API
Provides downloadable, printable customer invoice data and HTML cash memos.

* **Endpoint (JSON format):** `GET /api/ecommerce/orders/:id/invoice?format=json`
* **Endpoint (HTML Printable):** `GET /api/ecommerce/orders/:id/invoice?format=html`
* **Headers:** `x-api-secret`, `Authorization: Bearer <token>`

---

## 3. Development Implementation Architecture

The following modifications are being executed in the `jaduBazar-Customer-App-main` codebase:

```mermaid
graph TD
    A["Backend ERP Server<br>(jaduerp.aamardokan.online)"] -->|x-api-secret & Bearer Token| B["API Endpoints Registry<br>(src/api/endpoints.ts)"]
    B --> C["RTK Query & Services Layer"]
    C --> C1["authApi.ts (OTP Login)"]
    C --> C2["paymentApi.ts (Init & Callback)"]
    C --> C3["reviewApi.ts (Reviews & Ratings)"]
    C --> C4["riderApi.ts / orderApi.ts (Riders & Invoices)"]
    C --> C5["uploadService.ts (Multipart Upload)"]
    C1 --> D1["LoginScreen.tsx (Phone OTP Tab)"]
    C2 --> D2["PaymentGatewayModal.tsx (Checkout)"]
    C3 --> D3["ProfileScreen.tsx (Reviews Tab)"]
    C4 --> D4["ProfileScreen.tsx (Rider Hub) & OrderTrackingScreen.tsx"]
    C5 --> D5["PrescriptionUploadModal.tsx (Pharmacy)"]
```

---

## 4. Implementation Checklist

- [x] Verified all 7 new endpoints live on `https://jaduerp.aamardokan.online/api/ecommerce`.
- [ ] **Step 1:** Update `src/api/endpoints.ts` with newly standardized endpoints (`/auth/otp/*`, `/payment/*`, `/upload`, `/notifications/token`, `/reviews`, `/riders`, `/orders/:id/invoice`).
- [ ] **Step 2:** Update `src/api/rtk/authApi.ts` to include `sendOtp` and `verifyOtp` mutation hooks.
- [ ] **Step 3:** Update `src/api/rtk/paymentApi.ts` to call `/payment/methods`, `/payment/init`, and `/payment/callback`.
- [ ] **Step 4:** Update `src/api/rtk/reviewApi.ts` and `src/api/services/review.service.ts` to fetch and post live reviews.
- [ ] **Step 5:** Create/update `src/api/rtk/riderApi.ts` to fetch `/riders` and populate `ProfileScreen.tsx` (Delivery tab).
- [ ] **Step 6:** Update `PrescriptionUploadModal.tsx` to upload to `/upload` with category `prescriptions`.
- [ ] **Step 7:** Connect `handleViewInvoice` in `OrdersScreen.tsx` to open the printable HTML invoice / receipt.
