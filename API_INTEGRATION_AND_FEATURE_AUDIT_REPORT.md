# JaduBazar Customer App — Unconnected Pages & Missing APIs Audit Report

> **Date:** October 27, 2026  
> **Project:** `jaduBazar-Customer-App-main` (React Native / Expo SDK 58)  
> **Backend API Base URL:** `https://jaduerp.aamardokan.online/api/ecommerce`  
> **Audit Scope:** Comprehensive audit of all screens, tabs, modals, and UI features that currently exist in the frontend application but lack backend API connections (running via mock data, local storage, or simulated timers).

---

## 1. Executive Summary

A comprehensive audit of the client application codebase and the live backend ERP server was performed. The frontend storefront is built as a hybrid architecture:

1. **Live Storefront Verticals (100% Connected):**
   - Catalog browsing and cart operations for **Retail (E-Commerce)**, **Grocery**, **Food Delivery**, **Pharmacy**, and **Services**, as well as **Global Search** and **Promotional Offers**, are connected to live API endpoints and receiving real-time data (`200 OK`).
2. **Basic Authentication & Addresses (Connected):**
   - User Registration (`POST /auth/registration`), Login with Email/Phone & Password (`POST /auth/login`), User Profile fetching (`GET /auth/me`), and Saved Delivery Addresses (`/client/addresses`) are live.
3. **Advanced Interactive & Real-Time Features (UNCONNECTED / Missing API):**
   - The UI includes complete screens and interactive modals for **Online Payment Gateways (bKash/Nagad/Card)**, **Live Rider Chat**, **24/7 Live Support Desk**, **Real-Time GPS Map Tracking**, **In-App Rider Calling**, **Push Notifications**, **Delivery Partners Hub**, **Cloud Wishlist Sync**, and **Prescription Uploads**.
   - These features currently operate in a **simulated, offline, or mock state** (`setTimeout` timers, local `AsyncStorage`, or empty state arrays) because the corresponding live backend endpoints return `404 Not Found` or lack WebSocket streaming channels.

---

## 2. Summary Table of Unconnected Pages & Features

|   #    | Page / Feature                                  | Component / Screen File                                                                                                                                                                                                     | Current UI Status                         | Missing Backend API / Service                                          |
| :----: | ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- | ---------------------------------------------------------------------- |
| **1**  | **Payment Gateway Wizard (bKash, Nagad, Card)** | [`PaymentGatewayModal.tsx`](file:///d:/jaduBazar-Customer-App-main/src/components/checkout/PaymentGatewayModal.tsx) (`CheckoutScreen`)                                                                                      | ⚠️ 100% Fake / Timer-based simulation     | `POST /payments/initiate`<br>`POST /payments/callback`                 |
| **2**  | **Live Rider Chat & Messaging**                 | [`RiderChatModal.tsx`](file:///d:/jaduBazar-Customer-App-main/src/components/order/RiderChatModal.tsx) (`OrderTrackingScreen`)                                                                                              | ⚠️ Fake auto-reply timer                  | `GET /orders/:id/rider/chat/messages`<br>WebSocket / Socket.io channel |
| **3**  | **24/7 Live Support Desk**                      | [`SupportChatFloatingButton.tsx`](file:///d:/jaduBazar-Customer-App-main/src/components/support/SupportChatFloatingButton.tsx) (Global)                                                                                     | ⚠️ Pre-defined local bot                  | `POST /support/chat`<br>Live agent chatback API                        |
| **4**  | **Live GPS Route & Rider Tracking Map**         | [`OrderTrackingScreen.tsx`](file:///d:/jaduBazar-Customer-App-main/src/screens/Orders/OrderTrackingScreen.tsx)                                                                                                              | ⚠️ Graphical animation (No real map)      | `react-native-maps`<br>`GET /tracking/live` (404 Not Found)            |
| **5**  | **In-App VoIP / Voice Calling to Rider**        | [`OrderTrackingScreen.tsx`](file:///d:/jaduBazar-Customer-App-main/src/screens/Orders/OrderTrackingScreen.tsx) / [`RiderChatModal.tsx`](file:///d:/jaduBazar-Customer-App-main/src/components/order/RiderChatModal.tsx)     | ⚠️ Opens standard phone cellular dialer   | VoIP / WebRTC / Agora SDK<br>Masked phone server gateway               |
| **6**  | **Delivery Partners & Rider Hub Tab**           | [`ProfileScreen.tsx`](file:///d:/jaduBazar-Customer-App-main/src/screens/Profile/ProfileScreen.tsx) (`delivery` tab)                                                                                                        | ❌ Blank / Zero data loaded               | `GET /client/deliveries`<br>`GET /client/assigned-riders`              |
| **7**  | **Push Notification Center**                    | [`NotificationsScreen.tsx`](file:///d:/jaduBazar-Customer-App-main/src/screens/Notifications/NotificationsScreen.tsx) / [`ProfileScreen.tsx`](file:///d:/jaduBazar-Customer-App-main/src/screens/Profile/ProfileScreen.tsx) | ❌ Blank state array (`[]`)               | `POST /client/push-token`<br>FCM / Expo Push Notification server       |
| **8**  | **Server-Synced Cloud Wishlist**                | [`WishlistScreen.tsx`](file:///d:/jaduBazar-Customer-App-main/src/screens/Wishlist/WishlistScreen.tsx) / Product Heart Buttons                                                                                              | ⚠️ Local-only storage (`AsyncStorage`)    | `GET /client/wishlist` (404 Not Found)<br>`POST /client/wishlist`      |
| **9**  | **Customer Reviews & Ratings Submission**       | [`ProfileScreen.tsx`](file:///d:/jaduBazar-Customer-App-main/src/screens/Profile/ProfileScreen.tsx) (`reviews` tab)                                                                                                         | ⚠️ Local-only storage (`AsyncStorage`)    | `GET /reviews` (404 Not Found)<br>`POST /reviews` (404 Not Found)      |
| **10** | **Prescription Camera & Gallery Upload**        | [`PrescriptionUploadModal.tsx`](file:///d:/jaduBazar-Customer-App-main/src/components/Pharmacy/PrescriptionUploadModal.tsx) (`Pharmacy`)                                                                                    | ❌ Upload fails with 404                  | `POST /upload` (404 Not Found)<br>`POST /pharmacy/prescriptions` (404) |
| **11** | **User Profile Picture / Avatar Upload**        | [`ProfileScreen.tsx`](file:///d:/jaduBazar-Customer-App-main/src/screens/Profile/ProfileScreen.tsx) (Avatar Edit Modal)                                                                                                     | ⚠️ Local image picker only                | `POST /upload` (404 Not Found)                                         |
| **12** | **Service Date & Time Slot Booking**            | [`ServiceDetailView.tsx`](file:///d:/jaduBazar-Customer-App-main/src/components/Services/ServiceDetailView.tsx) (`Services`)                                                                                                | ⚠️ Added as basic e-commerce item to cart | `GET /services/slots` (404 Not Found)<br>`POST /services/book`         |
| **13** | **SMS OTP Login & Verification**                | [`LoginScreen.tsx`](file:///d:/jaduBazar-Customer-App-main/src/screens/Auth/Login/LoginScreen.tsx) (Auth)                                                                                                                   | ❌ Unconnected (Requires password)        | `POST /auth/send-otp`<br>`POST /auth/verify-otp`                       |
| **14** | **PDF Order Invoice / Receipt Download**        | [`OrdersScreen.tsx`](file:///d:/jaduBazar-Customer-App-main/src/screens/Orders/OrdersScreen.tsx) (`handleViewInvoice`)                                                                                                      | ⚠️ Local text alert popup                 | `GET /orders/:id/invoice` (PDF)                                        |

---

## 3. Detailed Technical Breakdown of Unconnected Features

---

### 1. Payment Gateway Modal (bKash / Nagad / SSLCommerz Card)

- **File Location:** [`src/components/checkout/PaymentGatewayModal.tsx`](file:///d:/jaduBazar-Customer-App-main/src/components/checkout/PaymentGatewayModal.tsx)
- **Screen:** `CheckoutScreen.tsx`
- **Existing UI Elements:**
  - Multi-step interactive payment wizard branded for bKash (Pink), Nagad (Orange), and SSLCommerz (Blue):
    - **Step 1:** Wallet number / Card details (Card Number, Expiry Date, CVV, Cardholder Name).
    - **Step 2:** SMS OTP verification input screen with countdown.
    - **Step 3:** Secret PIN input screen and final "Confirm Payment" button.
- **Current Implementation:**
  - 100% simulated client-side. When the user enters their PIN and presses "Confirm", a timer (`setTimeout(..., 1200ms)`) simulates network activity and triggers `onSuccess`. The cart is cleared locally and the app redirects to the order success screen.
- **Missing Backend API:**
  - `POST /payments/initiate` returns `404 Not Found`.
  - `POST /payments/callback` returns `404 Not Found`.
  - Backend integration with merchant payment gateways (bKash Checkout API, Nagad Direct Payment, or SSLCommerz IPN) is missing.

---

### 2. Live Rider Chat & Messaging Modal

- **File Location:** [`src/components/order/RiderChatModal.tsx`](file:///d:/jaduBazar-Customer-App-main/src/components/order/RiderChatModal.tsx)
- **Screen:** `OrderTrackingScreen.tsx`, `ProfileScreen.tsx`
- **Existing UI Elements:**
  - Sliding bottom sheet modal.
  - Assigned rider profile (Name, photo, phone number, active delivery badge).
  - Conversation bubble feed (Customer outgoing messages vs. Rider incoming messages).
  - Quick-reply pills: _"Which road are you on?"_, _"Please call when at the gate"_, _"Drive safely"_, _"Will it take long?"_.
  - Message input text field with real-time send button.
- **Current Implementation:**
  - When the user sends a message, it is appended to local state. Because no live socket is open, a hardcoded timer (`setTimeout(..., 1200ms)`) generates a static fake rider response: _"Thank you, I am on my way with your order..."_.
- **Missing Backend API:**
  - `GET /orders/:id/rider/chat/messages` is missing (no chat history persisted on server).
  - No two-way real-time communication channel (**WebSocket / Socket.io / Firebase Realtime**) is available on the backend.

---

### 3. 24/7 Live Customer Support Desk

- **File Location:** [`src/components/support/SupportChatFloatingButton.tsx`](file:///d:/jaduBazar-Customer-App-main/src/components/support/SupportChatFloatingButton.tsx)
- **Screen:** Global Floating Action Button (available across Home and vertical feeds).
- **Existing UI Elements:**
  - Floating Helpdesk button with unread pulse badge.
  - Live customer support chat window.
  - 4 automated quick-action inquiry buttons: _"Order Tracking Help"_, _"Refund & Return Policy"_, _"Payment Issues"_, _"Speak with Live Support Agent"_.
- **Current Implementation:**
  - 100% client-side automated FAQ bot. Responses are hardcoded strings bundled directly in the frontend code.
- **Missing Backend API:**
  - `POST /support/chat` returns `404 Not Found`.
  - No customer support ticket system or live helpdesk agent backend is integrated.

---

### 4. Live GPS Route & Rider Tracking Map

- **File Location:** [`src/screens/Orders/OrderTrackingScreen.tsx`](file:///d:/jaduBazar-Customer-App-main/src/screens/Orders/OrderTrackingScreen.tsx)
- **Screen:** `OrderTrackingScreen.tsx`
- **Existing UI Elements:**
  - 5-stage order fulfillment timeline: Confirmed ➔ Preparing ➔ Ready ➔ Out for Delivery ➔ Delivered.
  - Dark-mode GPS telemetry card with animated pulsating green "LIVE" badge.
  - Vendor store pin, moving rider scooter badge, and customer delivery destination pin along a connecting route line.
  - Estimated delivery arrival time (ETA: "45 Minutes").
- **Current Implementation:**
  - This is a purely visual CSS/React Native View animation. It is not an actual interactive vector or satellite map.
- **Missing Backend API:**
  - `react-native-maps` library is NOT installed in `package.json`.
  - Backend endpoint `GET /tracking/live` returns `404 Not Found`.
  - There is no telematics streaming endpoint or WebSocket channel delivering live rider latitude/longitude coordinates.

---

### 5. In-App VoIP / Voice Calling to Rider

- **File Location:** [`src/screens/Orders/OrderTrackingScreen.tsx`](file:///d:/jaduBazar-Customer-App-main/src/screens/Orders/OrderTrackingScreen.tsx), [`src/components/order/RiderChatModal.tsx`](file:///d:/jaduBazar-Customer-App-main/src/components/order/RiderChatModal.tsx)
- **Existing UI Elements:**
  - Green "Call Rider" action button with phone icon.
  - "Masked Calls: 100% Active" privacy badge.
- **Current Implementation:**
  - Pressing the button invokes `Linking.openURL('tel:+88017...')`, opening the user's mobile OS cellular phone dialer.
- **Missing Backend API:**
  - In-app VoIP audio streaming (via WebRTC, Agora RTC SDK, Twilio Voice, or LiveKit) is not implemented.
  - No server-side virtual number masking gateway exists to hide customer/rider phone numbers.

---

### 6. Delivery Partners & Rider Hub Tab

- **File Location:** [`src/screens/Profile/ProfileScreen.tsx`](file:///d:/jaduBazar-Customer-App-main/src/screens/Profile/ProfileScreen.tsx) (`activeTab === 'delivery'`)
- **Screen:** Profile Screen ➔ "Delivery Partners & Rider Hub"
- **Existing UI Elements:**
  - Dedicated Rider Hub dashboard card.
  - 3 real-time metrics: Active Deliveries count, Assigned Riders count, Privacy Protection status.
  - Order filter pills: "All Orders", "Active Deliveries", "Completed".
  - Search input: "Search order or rider...".
  - Delivery order cards showing assigned rider avatar, name, vehicle details, contact button, and live status.
- **Current Implementation:**
  - **Completely blank (Zero Data)**. The state `const [deliveryOrders, setDeliveryOrders] = useState<DeliveryOrderItem[]>([])` is initialized to an empty array and never populated by any API call. Users always see "No Active Deliveries or Riders".
- **Missing Backend API:**
  - There is no endpoint to fetch the authenticated customer's assigned delivery riders (`GET /client/deliveries` or `GET /client/assigned-riders` is needed).

---

### 7. Cloud Push Notification Center

- **File Location:** [`src/screens/Notifications/NotificationsScreen.tsx`](file:///d:/jaduBazar-Customer-App-main/src/screens/Notifications/NotificationsScreen.tsx), [`src/screens/Profile/ProfileScreen.tsx`](file:///d:/jaduBazar-Customer-App-main/src/screens/Profile/ProfileScreen.tsx)
- **Existing UI Elements:**
  - Notifications header with total notification counter badge.
  - Notification item cards: Status icon, title, relative timestamp, full message text, unread indicator dot.
  - Filter tabs and clear all actions.
- **Current Implementation:**
  - Initialized to an empty array (`[]`). No notifications are loaded from the network.
- **Missing Backend API:**
  - Client device push token registration (`POST /client/push-token`) is missing.
  - Push notification dispatch triggers on order state changes (via Firebase Cloud Messaging or Expo Push Notifications) are not configured on the backend.

---

### 8. Server-Synced Cloud Wishlist

- **File Location:** [`src/screens/Wishlist/WishlistScreen.tsx`](file:///d:/jaduBazar-Customer-App-main/src/screens/Wishlist/WishlistScreen.tsx), [`src/store/wishlistStore.ts`](file:///d:/jaduBazar-Customer-App-main/src/store/wishlistStore.ts)
- **Existing UI Elements:**
  - Favorite / Wishlist toggle heart buttons on all product cards.
  - Wishlist management screen: Item count badge, product grid, single-click "Add All to Cart" button, individual remove buttons.
- **Current Implementation:**
  - Wishlist items are stored solely in local device memory (`AsyncStorage`) via `wishlistStore`.
- **Missing Backend API:**
  - `GET /client/wishlist`, `POST /client/wishlist`, and `DELETE /client/wishlist/:id` return `404 Not Found` on the live ERP server.
  - As a result, wishlist data does not persist across different devices or survive app uninstalls.

---

### 9. Customer Reviews & Ratings Submission

- **File Location:** [`src/screens/Profile/ProfileScreen.tsx`](file:///d:/jaduBazar-Customer-App-main/src/screens/Profile/ProfileScreen.tsx) (`activeTab === 'reviews'`), [`src/api/services/review.service.ts`](file:///d:/jaduBazar-Customer-App-main/src/api/services/review.service.ts)
- **Existing UI Elements:**
  - 5-star rating selector, review commentary text area, and submit button.
  - Profile tab "My Past Reviews": Displaying reviewed product name, category badge, formatted date, star rating, and user comment.
- **Current Implementation:**
  - Submitted reviews are saved only into local `AsyncStorage`.
- **Missing Backend API:**
  - Both `GET /reviews` and `POST /reviews` return `404 Not Found` on the live server. Reviews are never saved to the central database or visible to other customers.

---

### 10. Prescription Camera & Gallery Upload

- **File Location:** [`src/components/Pharmacy/PrescriptionUploadModal.tsx`](file:///d:/jaduBazar-Customer-App-main/src/components/Pharmacy/PrescriptionUploadModal.tsx)
- **Screen:** Pharmacy Storefront (`PharmacyPage.tsx`)
- **Existing UI Elements:**
  - Camera capture option (`expo-image-picker`).
  - Device photo library picker option.
  - Image preview thumbnail with delete/replace buttons.
  - Patient delivery notes and medicine names text field.
  - Prescription submission confirmation card.
- **Current Implementation:**
  - Selecting an image and tapping "Submit Prescription" fails with a network error.
- **Missing Backend API:**
  - Multipart form-data image upload endpoint `POST /upload` returns `404 Not Found`.
  - Prescription registration endpoint `POST /pharmacy/prescriptions` returns `404 Not Found`.

---

### 11. User Profile Picture / Avatar Upload

- **File Location:** [`src/screens/Profile/ProfileScreen.tsx`](file:///d:/jaduBazar-Customer-App-main/src/screens/Profile/ProfileScreen.tsx)
- **Existing UI Elements:**
  - Profile header avatar with camera overlay badge.
  - Gallery / Camera image selection picker.
- **Current Implementation:**
  - An image can be selected in the UI, but it cannot be persisted to the server.
- **Missing Backend API:**
  - `POST /upload` returns `404 Not Found`. There is no cloud storage service (S3/Cloudinary/Local disk) to generate image URLs and update the user's profile record.

---

### 12. Service Date & Time Slot Booking

- **File Location:** [`src/components/Services/ServiceDetailView.tsx`](file:///d:/jaduBazar-Customer-App-main/src/components/Services/ServiceDetailView.tsx)
- **Screen:** Services Storefront ➔ Service Detail View
- **Existing UI Elements:**
  - Service calendar date selector (Today, Tomorrow, Monday, Tuesday...).
  - 4 daily time slot selector chips (09:00 AM–12:00 PM, 12:00 PM–03:00 PM, 03:00 PM–06:00 PM, 06:00 PM–09:00 PM).
  - "Book Service Now" action button.
- **Current Implementation:**
  - When the user selects a date and slot and taps "Book Service Now", the app treats the service as a standard e-commerce item, pushes it into `cartStore.addItem`, and redirects to checkout. The selected date, time slot, and technician requirements are not sent to any booking engine.
- **Missing Backend API:**
  - `GET /services/slots` returns `404 Not Found`.
  - There is no reservation endpoint (`POST /services/book`) to lock in technician time slots.

---

### 13. SMS OTP Login & Verification

- **File Location:** [`src/screens/Auth/Login/LoginScreen.tsx`](file:///d:/jaduBazar-Customer-App-main/src/screens/Auth/Login/LoginScreen.tsx)
- **Existing UI Elements:**
  - Mobile phone number input field and "Send OTP" button.
- **Current Implementation:**
  - Disabled / non-functional. Users are required to authenticate using an email/phone plus a pre-set static password.
- **Missing Backend API:**
  - Backend endpoints `POST /auth/send-otp` and `POST /auth/verify-otp` do not exist.
  - SMS gateway integration (e.g. Greenweb, SSL Wireless, Twilio) is not configured on the backend.

---

### 14. PDF Order Invoice / Cash Memo Download

- **File Location:** [`src/screens/Orders/OrdersScreen.tsx`](file:///d:/jaduBazar-Customer-App-main/src/screens/Orders/OrdersScreen.tsx) (`handleViewInvoice`), [`src/screens/Orders/OrderTrackingScreen.tsx`](file:///d:/jaduBazar-Customer-App-main/src/screens/Orders/OrderTrackingScreen.tsx)
- **Existing UI Elements:**
  - "View Invoice" / "Download Receipt" action button.
- **Current Implementation:**
  - Tapping the button simply opens a local text `Alert.alert` displaying order ID, date, and subtotal.
- **Missing Backend API:**
  - There is no PDF generation or invoice download endpoint on the server (`GET /orders/:id/invoice` is missing).

---

## 4. Backend Developer API Specifications (Required Endpoints)

Provide this section directly to your backend development team. Developing the following endpoints will make all 14 frontend features fully functional without requiring redesigns:

### 1. Payment Gateway API (Initiation & Callback)

```http
# 1. Initiate Payment Session (bKash / Nagad / SSLCommerz)
POST /api/ecommerce/payments/initiate
Content-Type: application/json
Authorization: Bearer <user_token>

Request Body:
{
  "orderId": "JB-10023",
  "paymentMethod": "bkash", // 'bkash' | 'nagad' | 'card'
  "amount": 1250,
  "callbackUrl": "jadubazar://payment/callback"
}

Response (200 OK):
{
  "success": true,
  "paymentUrl": "https://sandbox.bKash.com/checkout/payment/...",
  "transactionId": "TRX-998811"
}

# 2. Payment Callback Verification
POST /api/ecommerce/payments/callback
Content-Type: application/json

Request Body:
{
  "orderId": "JB-10023",
  "transactionId": "TRX-998811",
  "paymentMethod": "bkash",
  "status": "success",
  "bankTrxId": "BNK-445566"
}

Response (200 OK):
{
  "success": true,
  "orderStatus": "PAID"
}
```

---

### 2. Live Rider Chat & Socket API

```http
# 1. Fetch Order Chat History
GET /api/ecommerce/orders/:id/rider/chat/messages
Authorization: Bearer <user_token>

Response (200 OK):
{
  "success": true,
  "messages": [
    {
      "id": "msg-1",
      "sender": "customer",
      "text": "Which road are you on?",
      "timestamp": "2026-10-27T12:30:00Z"
    },
    {
      "id": "msg-2",
      "sender": "rider",
      "text": "I am at the main road crossing, arriving in 5 mins.",
      "timestamp": "2026-10-27T12:31:00Z"
    }
  ]
}

# 2. Real-Time Socket.io Events
Event: "order:chat:join"       Payload: { orderId: "JB-10023", userId: "..." }
Event: "order:chat:send"       Payload: { orderId: "JB-10023", message: "...", sender: "customer" }
Event: "order:chat:receive"    Payload: { orderId: "JB-10023", message: "...", sender: "rider", timestamp: "..." }
```

---

### 3. Rider Live GPS Tracking API

```http
# 1. Fetch Current Rider Telemetry
GET /api/ecommerce/orders/:id/rider/location
Authorization: Bearer <user_token>

Response (200 OK):
{
  "success": true,
  "orderId": "JB-10023",
  "rider": {
    "name": "Abul Hasan",
    "phone": "+8801712345678",
    "latitude": 23.8103,
    "longitude": 90.4125,
    "speed": 22.5,
    "estimatedTimeMins": 15
  }
}

# 2. WebSocket Telemetry Channel
Channel: "rider:location:<orderId>"
Payload: { "latitude": 23.8103, "longitude": 90.4125, "bearing": 180, "etaMins": 14 }
```

---

### 4. Delivery Partners & Rider Hub API

```http
# Fetch Customer Deliveries and Assigned Partners
GET /api/ecommerce/client/deliveries
Authorization: Bearer <user_token>

Response (200 OK):
{
  "success": true,
  "deliveries": [
    {
      "id": "JB-DLV-8821",
      "orderId": "JB-10023",
      "status": "active", // 'active' | 'completed'
      "itemsSummary": "Fresh Grocery & Vegetables",
      "createdAt": "2026-10-27T11:00:00Z",
      "rider": {
        "id": "r-101",
        "name": "Abul Hasan",
        "phone": "+8801712345678",
        "avatar": "https://images.unsplash.com/...",
        "vehicle": "Honda Wave (Dhaka Metro-Ha 12-3456)",
        "rating": 4.9
      }
    }
  ]
}
```

---

### 5. Cloud Push Notifications API

```http
# 1. Register Device Push Token
POST /api/ecommerce/client/push-token
Content-Type: application/json
Authorization: Bearer <user_token>

Request Body:
{
  "pushToken": "ExponentPushToken[xxxxxxxxxxxx]",
  "platform": "android" // 'android' | 'ios'
}

# 2. Fetch User Notifications Feed
GET /api/ecommerce/notifications
Authorization: Bearer <user_token>

Response (200 OK):
{
  "success": true,
  "notifications": [
    {
      "id": "notif-1",
      "title": "Out for Delivery!",
      "message": "Rider Abul Hasan has departed with your order.",
      "time": "10 minutes ago",
      "isRead": false
    }
  ]
}
```

---

### 6. Cloud Wishlist & Reviews API

```http
# 1. Wishlist Operations (Currently returning 404)
GET /api/ecommerce/client/wishlist
POST /api/ecommerce/client/wishlist
DELETE /api/ecommerce/client/wishlist/:productId
Authorization: Bearer <user_token>

# 2. Product Reviews Operations (Currently returning 404)
GET /api/ecommerce/reviews?productId=123
POST /api/ecommerce/reviews
Authorization: Bearer <user_token>

Request Body:
{
  "productId": "123",
  "rating": 5,
  "comment": "Outstanding quality and quick delivery!"
}
```

---

### 7. Prescription & Multipart Image Upload API

```http
# 1. Multipart Image Upload (Prescriptions & Profile Avatars)
POST /api/ecommerce/upload
Content-Type: multipart/form-data
Authorization: Bearer <user_token>

Form Data:
- file: (binary image file)
- folder: "prescriptions" // or 'avatars'

Response (200 OK):
{
  "success": true,
  "imageUrl": "https://jaduerp.aamardokan.online/uploads/prescriptions/rx-101.jpg"
}

# 2. Prescription Order Registration
POST /api/ecommerce/pharmacy/prescriptions
Content-Type: application/json
Authorization: Bearer <user_token>

Request Body:
{
  "imageUrl": "https://jaduerp.aamardokan.online/uploads/prescriptions/rx-101.jpg",
  "notes": "Paracetamol 500mg, Napa Extra, 1 Strip",
  "address": "House 12, Road 4, Banani, Dhaka"
}
```

---

### 8. Service Scheduling & Slot Booking API

```http
# 1. Fetch Available Booking Slots for a Service
GET /api/ecommerce/services/slots?serviceId=srv-456
Authorization: Bearer <user_token>

Response (200 OK):
{
  "success": true,
  "availableDates": ["2026-10-28", "2026-10-29", "2026-10-30"],
  "timeSlots": [
    { "id": "slot-1", "label": "09:00 AM – 12:00 PM", "isAvailable": true },
    { "id": "slot-2", "label": "12:00 PM – 03:00 PM", "isAvailable": true }
  ]
}

# 2. Confirm Service Slot Booking
POST /api/ecommerce/services/book
Content-Type: application/json
Authorization: Bearer <user_token>

Request Body:
{
  "serviceId": "srv-456",
  "bookingDate": "2026-10-28",
  "slotId": "slot-1",
  "address": "Banani, Dhaka"
}
```

---

## 5. Summary & Implementation Roadmap

1. **Zero Code Changes Made to the Frontend:**
   - As instructed, no modifications were made to the React Native application codebase.
2. **Current Functional Scope:**
   - All 5 commercial verticals (Retail, Grocery, Food, Pharmacy, Services) are fully connected to live catalog APIs. Customers can browse, search, add products to their carts, validate promo coupons, and place orders via Cash on Delivery.
3. **Recommended Implementation Order for the Backend Team:**
   - **Phase 1 (Essential Revenue):** Payment Gateway API (`/payments/initiate` & `/payments/callback`).
   - **Phase 2 (Customer Operations):** Cloud Wishlist, Reviews, and Multipart File Uploads (`/upload`, `/pharmacy/prescriptions`).
   - **Phase 3 (Fulfillment Experience):** Rider Hub API, Real-Time Socket Gateway for Rider Chat, and Live GPS Coordinate Stream.
   - **Phase 4 (Customer Retention):** Cloud Push Notifications and Service Slot Reservation.
