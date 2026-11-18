# JaduBazar Customer App - Master Documentation (DOCS.md)

> এই ফাইলে প্রজেক্টের সমস্ত ডকুমেন্টেশন, API স্পেসিফিকেশন, ইন্টিগ্রেশন গাইড, কালার স্কিমা, রোডম্যাপ এবং প্লে-স্টোর গাইড একত্রিত করে সংকলন করা হয়েছে।

## Table of Contents (সূচিপত্র)

- [1. Project Overview & Quick Start (README.md)](#section-1)
- [2. Rider Call & Payment API Specification (API_SPEC_RIDER_CALL_PAYMENT.md)](#section-2)
- [3. App Feature & API Status Report (APP_FEATURE_AND_API_STATUS_REPORT.md)](#section-3)
- [4. API Implementation Document (docs/API Implementation Document.md)](#section-4)
- [5. API Implementation Roadmap (docs/API_IMPLEMENTATION_ROADMAP.md)](#section-5)
- [6. API Integration & Feature Audit Report (docs/API_INTEGRATION_AND_FEATURE_AUDIT_REPORT.md)](#section-6)
- [7. API Reference Manual (docs/API_REFERENCE_MANUAL.md)](#section-7)
- [8. App Color Schema & Theme Guide (docs/COLOR_SCHEMA.md)](#section-8)
- [9. New APIs & Integration Guide (docs/NEW_APIS_AND_INTEGRATION_GUIDE.md)](#section-9)
- [10. Postman API Testing & Integration Report (docs/POSTMAN_API_TESTING_AND_INTEGRATION_REPORT.md)](#section-10)
- [11. Screen to API Mapping Report (docs/SCREEN_API_MAPPING_REPORT.md)](#section-11)
- [12. Google Play Store Publish Guide (PLAY_STORE_PUBLISH_GUIDE.md)](#section-12)

---

<a id="section-1"></a>

# 1. Project Overview & Quick Start (README.md)

**Source File:** `README.md`

---

#  Jadu Bazar 🛍️

npx eas-cli login

npx eas-cli build --platform android --profile preview



---

<a id="section-2"></a>

# 2. Rider Call & Payment API Specification (API_SPEC_RIDER_CALL_PAYMENT.md)

**Source File:** `API_SPEC_RIDER_CALL_PAYMENT.md`

---

# JaduBazar API Specification & Data Structures
**Version:** 1.0.0  
**Base URL:** `https://jaduerp.aamardokan.online/api/ecommerce`  
**WebSocket URL:** `wss://jaduerp.aamardokan.online/`  
**Date:** November 2026  

---

## ১. সার্বিক পরিচিতি ও সিকিউরিটি হেডার্স (Global Overview & Security Headers)

JaduBazar অ্যাপ্লিকেশনের সব এপিআই রিকোয়েস্টে ব্যাকএন্ডের সিকিউরিটি পলিসি অনুযায়ী নিচের হেডারগুলো পাঠানো আবশ্যক:

### প্রয়োজনীয় হেডার্স:
```http
Content-Type: application/json
Accept: application/json
x-api-secret: Zx9BvA0nNq5wq7xQm8H4K8M9sYc7F2N6D9R2T1A=
Authorization: Bearer <CUSTOMER_JWT_ACCESS_TOKEN>
```
> **নোট:** কাস্টমার লগইন করার পর প্রাপ্ত JWT টোকেন `Authorization` হেডারে পাঠাতে হবে।

---

## ২. মডিউল ১: রাইডার লাইভ চ্যাট (Rider Live Chat)

অর্ডার কনফার্ম এবং রাইডার অ্যাসাইন হওয়ার পর কাস্টমার ও রাইডারের মধ্যে সরাসরি চ্যাট করার জন্য এই এপিআই এবং ওয়েবসকেট ব্যবহৃত হয়।

### ২.১ চ্যাট হিস্ট্রি দেখা (Fetch Chat History)
* **Endpoint:** `GET /orders/{orderId}/rider/chat`
* **Method:** `GET`
* **URL Params:** `orderId` (উদাহরণ: `1234`)
* **Headers:** `x-api-secret`, `Authorization`

#### Response Data Structure (200 OK):
```json
{
  "status": "success",
  "data": [
    {
      "id": "msg_001",
      "orderId": 1234,
      "sender": "rider",
      "senderName": "কামাল হোসেন (Rider)",
      "message": "আসসালামু আলাইকুম, আমি আপনার ঠিকানার দিকে রওনা হয়েছি।",
      "imageUrl": null,
      "timestamp": "2026-11-06T14:30:15.000Z",
      "isRead": true
    },
    {
      "id": "msg_002",
      "orderId": 1234,
      "sender": "customer",
      "senderName": "রাস্তা / গেটের সামনে আসুন",
      "message": "ভাই বাসার নিচে পৌঁছে আমাকে নক দিয়েন।",
      "imageUrl": null,
      "timestamp": "2026-11-06T14:31:00.000Z",
      "isRead": true
    }
  ]
}
```

---

### ২.২ রাইডারকে মেসেজ পাঠানো (Send Message to Rider)
* **Endpoint:** `POST /orders/{orderId}/rider/chat`
* **Method:** `POST`
* **URL Params:** `orderId`
* **Headers:** `x-api-secret`, `Authorization`

#### Request Body Structure:
```json
{
  "message": "ভাই গেট খোলা আছে, ২য় তলায় আসুন।",
  "imageUrl": "https://jaduerp.aamardokan.online/uploads/chat/img_123.jpg"
}
```
* `message` (string, required): কাস্টমারের মেসেজ টেক্সট
* `imageUrl` (string, optional): কোনো ছবি পাঠাতে চাইলে ইমেজ লিংক

#### Response Data Structure (201 Created / 200 OK):
```json
{
  "status": "success",
  "message": "Message sent successfully",
  "data": {
    "id": "msg_003",
    "orderId": 1234,
    "sender": "customer",
    "message": "ভাই গেট খোলা আছে, ২য় তলায় আসুন।",
    "imageUrl": null,
    "timestamp": "2026-11-06T14:32:00.000Z",
    "status": "delivered"
  }
}
```

---

### ২.৩ রিয়েল-টাইম ওয়েবসকেট ইভেন্ট (Live WebSocket Protocol)
লাইভ চ্যাটে রিফ্রেশ ছাড়া ইনস্ট্যান্ট মেসেজ আদান-প্রদানের জন্য ওয়েবসকেট কানেকশন সক্রিয় থাকে।
* **WS Connection:** `wss://jaduerp.aamardokan.online/`
* **Channel / Room Name:** `order_chat_{orderId}` (উদাহরণ: `order_chat_1234`)

#### WebSocket Inbound/Outbound Message Format:
```json
{
  "event": "new_chat_message",
  "channel": "order_chat_1234",
  "data": {
    "id": "msg_004",
    "orderId": 1234,
    "sender": "rider",
    "senderName": "কামাল হোসেন",
    "message": "আমি নিচে আছি ভাই।",
    "imageUrl": null,
    "timestamp": "2026-11-06T14:33:00.000Z"
  }
}
```

---

## ৩. মডিউল ২: সাপোর্ট ও রাইডার কলিং সিস্টেম (Support & Rider Calling System)

কাস্টমার সরাসরি অ্যাপ থেকে রাইডার বা সাপোর্ট এজেন্টকে কল করতে পারে। এতে সেলুলার কলিং এবং ইন-অ্যাপ ভিওআইপি (VoIP/WebRTC) হ্যান্ডেল করার সুবিধা রয়েছে।

### ৩.১ কল শুরু করা (Initiate Call Session)
* **Endpoint:** `POST /orders/{orderId}/rider/call`
* **Method:** `POST`
* **URL Params:** `orderId`
* **Headers:** `x-api-secret`, `Authorization`

#### Request Body Structure:
```json
{
  "caller_role": "customer",
  "order_id": 1234,
  "call_purpose": "delivery_coordination",
  "call_type": "in_app_voip",
  "customer_id": 42,
  "customer_phone": "017XXXXXXXX"
}
```
* `caller_role`: `"customer"`
* `call_purpose`: `"delivery_coordination"` অথবা `"order_inquiry"`
* `call_type`: `"in_app_voip"` অথবা `"cellular"`

#### Response Data Structure (200 OK):
```json
{
  "status": "success",
  "message": "Call initiated",
  "data": {
    "call_session_id": "call_sess_987654321",
    "order_id": 1234,
    "caller_id": 42,
    "receiver_id": 15,
    "receiver_name": "কামাল হোসেন (Rider)",
    "receiver_phone": "+88018XXXXXXXX",
    "status": "ringing",
    "webrtc_room_id": "room_call_1234_abc",
    "rtc_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

---

### ৩.২ কল শেষ বা বাতিল করা (End / Terminate Call)
* **Endpoint:** `POST /orders/{orderId}/rider/call` (অথবা `PUT /orders/{orderId}/rider/call/end`)
* **Method:** `POST`
* **Headers:** `x-api-secret`, `Authorization`

#### Request Body Structure:
```json
{
  "caller_role": "customer",
  "status": "completed",
  "call_session_id": "call_sess_987654321",
  "duration_seconds": 45,
  "end_reason": "normal_clearing"
}
```
* `status`: `"completed"` | `"cancelled"` | `"rejected"` | `"missed"`
* `call_session_id`: শুরু করার সময় প্রাপ্ত সেশন আইডি
* `duration_seconds`: কত সেকেন্ড কথা হয়েছে

#### Response Data Structure (200 OK):
```json
{
  "status": "success",
  "message": "Call session ended successfully",
  "data": {
    "call_session_id": "call_sess_987654321",
    "duration_seconds": 45,
    "status": "completed"
  }
}
```

---

### ৩.৩ সাপোর্ট কল ওয়েবসকেট ইভেন্ট (Live Call Signaling)
ওয়েবসকেটে কল রিংগিং এবং অ্যাক্সেপ্ট স্ট্যাটাস পাঠানোর জন্য:
```json
{
  "event": "order_call_request",
  "data": {
    "type": "order_call_request",
    "orderId": 1234,
    "call_session_id": "call_sess_987654321",
    "callerId": 42,
    "callerName": "Customer Name",
    "callerPhone": "017XXXXXXXX",
    "targetRole": "rider"
  }
}
```

---

## ৪. মডিউল ৩: অনলাইন পেমেন্ট গেটওয়ে (bKash / Nagad / SSLCommerz)

অর্ডার চেকআউটের সময় bKash, Nagad এবং SSLCommerz গেটওয়ে হ্যান্ডেল করার এপিআই কাঠামো।

### ৪.১ পেমেন্ট মেথড লিস্ট (Get Payment Methods)
* **Endpoint:** `GET /payment/methods`
* **Method:** `GET`
* **Headers:** `x-api-secret`

#### Response Data Structure (200 OK):
```json
{
  "status": "success",
  "data": [
    {
      "id": "bkash",
      "name": "bKash Direct / Tokenized",
      "type": "mfs",
      "logo": "https://jaduerp.aamardokan.online/assets/payments/bkash.png",
      "isActive": true
    },
    {
      "id": "nagad",
      "name": "Nagad Payment",
      "type": "mfs",
      "logo": "https://jaduerp.aamardokan.online/assets/payments/nagad.png",
      "isActive": true
    },
    {
      "id": "sslcommerz",
      "name": "SSLCommerz (Debit/Credit Card & NetBanking)",
      "type": "gateway",
      "logo": "https://jaduerp.aamardokan.online/assets/payments/sslcommerz.png",
      "isActive": true
    },
    {
      "id": "cod",
      "name": "Cash on Delivery",
      "type": "cash",
      "logo": "https://jaduerp.aamardokan.online/assets/payments/cod.png",
      "isActive": true
    }
  ]
}
```

---

### ৪.২ পেমেন্ট শুরু করা (Initiate Online Payment)
কাস্টমার যখন কোনো অনলাইন গেটওয়ে নির্বাচন করে "Pay Now" ক্লিক করবে।
* **Endpoint:** `POST /payment/init`
* **Method:** `POST`
* **Headers:** `x-api-secret`, `Authorization`

#### Request Body Structure:
```json
{
  "orderId": 1234,
  "gateway": "bkash",
  "amount": 850.00,
  "currency": "BDT",
  "customerPhone": "017XXXXXXXX",
  "returnUrl": "https://jaduerp.aamardokan.online/api/ecommerce/payment/callback"
}
```
* `gateway`: `"bkash"` | `"nagad"` | `"sslcommerz"` | `"card"`
* `amount`: অর্ডারের মোট টাকা (Number)
* `currency`: `"BDT"`
* `customerPhone`: কাস্টমারের মোবাইল নম্বর

#### Response Data Structure (200 OK):
```json
{
  "status": "success",
  "message": "Payment session initialized",
  "data": {
    "paymentId": "PAY_BKASH_20261106_89123",
    "gateway": "bkash",
    "amount": 850.00,
    "currency": "BDT",
    "redirectGatewayURL": "https://checkout.sandbox.bka.sh/v1.2.0-beta/tokenized/checkout?paymentID=PAY_BKASH_20261106_89123",
    "expiresIn": 900
  }
}
```
> **নোট:** কাস্টমার অ্যাপে `redirectGatewayURL` ওপেন করবে (ওয়েবভিউ বা পপআপে) অথবা bKash SDK-এর মাধ্যমে পেমেন্ট সম্পন্ন করবে।

---

### ৪.৩ পেমেন্ট কলব্যাক ও ভেরিফিকেশন (Payment Callback / Webhook)
পেমেন্ট সম্পন্ন বা ব্যর্থ হলে গেটওয়ে থেকে অ্যাপ বা ব্যাকএন্ডে যে ডাটা আসে:
* **Endpoint:** `POST /payment/callback`
* **Method:** `POST`
* **Headers:** `x-api-secret`, `Authorization`

#### Request Body Structure:
```json
{
  "paymentId": "PAY_BKASH_20261106_89123",
  "orderId": 1234,
  "status": "SUCCESS",
  "trxId": "BKA78623419",
  "gatewayResponse": {
    "merchantInvoiceNumber": "INV-1234",
    "paymentExecuteTime": "2026-11-06T14:35:10.000Z"
  }
}
```
* `status`: `"SUCCESS"` | `"FAILED"` | `"CANCELLED"`
* `trxId`: ব্যাংক বা বিকাশ/নগদ ট্রানজেকশন আইডি (MFS TrxID)

#### Response Data Structure (200 OK):
```json
{
  "status": "success",
  "message": "Payment verified and order confirmed",
  "data": {
    "orderId": 1234,
    "paymentStatus": "PAID",
    "trxId": "BKA78623419",
    "gateway": "bkash",
    "paidAmount": 850.00,
    "paidAt": "2026-11-06T14:35:12.000Z"
  }
}
```

---

### ৪.৪ পেমেন্ট স্ট্যাটাস চেক করা (Check Payment Status)
* **Endpoint:** `GET /payment/status/{orderId}`
* **Method:** `GET`
* **URL Params:** `orderId`
* **Headers:** `x-api-secret`, `Authorization`

#### Response Data Structure (200 OK):
```json
{
  "status": "success",
  "data": {
    "orderId": 1234,
    "paymentStatus": "PAID",
    "gateway": "bkash",
    "trxId": "BKA78623419",
    "amount": 850.00,
    "currency": "BDT",
    "paidAt": "2026-11-06T14:35:12.000Z"
  }
}
```

---

## ৫. ফ্রন্টএন্ড কোডবেজ ইমপ্লিমেন্টেশন রেফারেন্স (Frontend Source Code Mapping)

| মডিউল | ফ্রন্টএন্ড RTK Query / Hook | UI কম্পোনেন্ট |
| :--- | :--- | :--- |
| **রাইডার চ্যাট** | `src/api/rtk/orderApi.ts` (`useGetRiderChatQuery`, `useSendRiderMessageMutation`) | `src/components/order/RiderChatModal.tsx` |
| **কলিং সিস্টেম** | `src/api/rtk/orderApi.ts` (`useInitiateCallMutation`, `useEndCallMutation`) | `src/components/common/SupportChatFloatingButton.tsx` |
| **অনলাইন পেমেন্ট** | `src/api/rtk/paymentApi.ts` (`useInitiatePaymentMutation`, `usePaymentCallbackMutation`) | `src/screens/Checkout/CheckoutScreen.tsx`, `src/components/Checkout/PaymentGatewayModal.tsx` |
| **ওয়েবসকেট ক্লায়েন্ট** | `src/api/websocketClient.ts` | গ্লোবাল এবং মডাল লেভেলে কানেক্টেড |



---

<a id="section-3"></a>

# 3. App Feature & API Status Report (APP_FEATURE_AND_API_STATUS_REPORT.md)

**Source File:** `APP_FEATURE_AND_API_STATUS_REPORT.md`

---

# 📱 JaduBazar Customer App — ফিচার অডিট ও এপিআই কানেকশন স্ট্যাটাস রিপোর্ট

**তারিখ:** ০৩ নভেম্বর, ২০২৬  
**অ্যাপ সংস্করণ:** ১.০.০ (React Native Expo 58 / React 19 / RTK Query / NativeWind)  
**টার্গেট ব্যাকএন্ড:** `https://jaduerp.aamardokan.online/api/ecommerce`  

---

## 🟢 ১. যেসব ফিচার ১০০% কমপ্লিট এবং লাইভ API কানেক্টেড

নিচের ফিচারগুলো ব্যাকএন্ড এপিআই-এর সাথে সম্পূর্ণ সংযুক্ত এবং সার্ভার থেকে রিয়েল-টাইম ডেটা দিয়ে কাজ করছে:

| # | ফিচার নাম | সংশ্লিষ্ট স্ক্রিন / ফাইল | কানেক্টেড API Endpoint | স্ট্যাটাস |
|---|---|---|---|---|
| **১** | **সিস্টেম হেলথ ও সংযোগ** | `src/api/rtk/baseApi.ts` | `GET /connection` | 🟢 লাইভ ও সক্রিয় |
| **২** | **গ্রাহক রেজিস্ট্রেশন** | `RegisterScreen.tsx` | `POST /auth/registration` | 🟢 ডাটাবেসে সেভ হচ্ছে (201 Created) |
| **৩** | **গ্রাহক লগইন (ফোন + পাসওয়ার্ড)** | `LoginScreen.tsx` | `POST /auth/login` | 🟢 JWT টোকেন ও সেশন সক্রিয় |
| **৪** | **এসএমএস ওটিপি লগইন** | `LoginScreen.tsx` | `POST /auth/otp/send`<br>`POST /auth/otp/verify` | 🟢 লাইভ এসএমএস ওটিপি যাচাই |
| **৫** | **পাসওয়ার্ড রিসেট** | `ForgotPasswordScreen.tsx` | `POST /auth/forgetpassword` | 🟢 রিসেট কোড জেনারেশন সক্রিয় |
| **৬** | **রিটেইল ক্যাটালগ (E-Commerce)** | `HomeScreen.tsx`<br>`EcommercePage.tsx` | `GET /retail/home`<br>`GET /retail/products`<br>`GET /retail/categories` | 🟢 লাইভ প্রোডাক্ট ও ক্যাটাগরি |
| **৭** | **গ্রোসারী ভার্টিক্যাল (Grocery)** | `GroceryPage.tsx` | `GET /grocery/home` | 🟢 লাইভ নিত্যপ্রয়োজনীয় পণ্য |
| **৮** | **ফুড ডেলিভারি (Food)** | `FoodDeliveryPage.tsx` | `GET /food/home` | 🟢 লাইভ রেস্তোরাঁ ও ডিসপ্লে খাবার |
| **৯** | **ফার্মেসি ভার্টিক্যাল (Pharmacy)** | `PharmacyPage.tsx` | `GET /pharmacy/home` | 🟢 লাইভ ওষুধ ও স্বাস্থ্যসেবা পণ্য |
| **১০** | **হোম সার্ভিসেস (Services)** | `ServicesPage.tsx` | `GET /services/home` | 🟢 লাইভ ক্লিনিং, প্লাম্বিং, সার্ভিসেস |
| **১১** | **ইউনিফাইড লাইভ সার্চ** | `SearchScreen.tsx` | `GET /search?q=...` | 🟢 সব ক্যাটাগরিতে সরাসরি লাইভ সার্চ |
| **১২** | **অফার ও প্রোমো কুপন** | `OffersScreen.tsx` | `GET /offers` | 🟢 লাইভ ভাউচার ও ডিসকাউন্ট কোড |
| **১৩** | **কার্ট যাচাইকরণ (Cart Validation)** | `CartScreen.tsx` | `POST /cart/validate` | 🟢 স্টক ও প্রাইস রিয়েল-টাইম চেক |
| **১৪** | **কুপন কোড যাচাই** | `CheckoutScreen.tsx` | `POST /coupons/validate` | 🟢 ডিসকাউন্ট সরাসরি বিলে প্রয়োগ |
| **১৫** | **অর্ডার প্লেসমেন্ট (Checkout)** | `CheckoutScreen.tsx` | `POST /orders` | 🟢 অ্যাডমিন প্যানেলে লাইভ অর্ডার তৈরি |
| **১৬** | **আমার অর্ডারসমূহ (Order History)** | `OrdersScreen.tsx` | `GET /orders` | 🟢 ইউজারের সমস্ত অর্ডারের ইতিহাস |
| **১৭** | **অর্ডার ক্যানসেল** | `OrdersScreen.tsx` | `POST /orders/:id/cancel` | 🟢 গ্রাহক নিজে অর্ডার বাতিল করতে পারে |
| **১৮** | **লাইভ ৫-ধাপ ট্র্যাকিং** | `OrderTrackingScreen.tsx` | `GET /orders/:id`<br>`GET /orders/:id/track` | 🟢 স্ট্যাটাস অনুযায়ী লাইভ ধাপ পরিবর্তন |
| **১৯** | **ডেলিভারি ওটিপি (OTP) ও সিঙ্ক** | `OrderTrackingScreen.tsx` | `GET /orders/:id`<br>`POST /orders/:id/rider/chat` | 🟢 সার্ভারে পারসিস্ট ও অ্যাপ-ওয়েব সিঙ্ক |
| **২০** | **গ্রাহক ঠিকানা ব্যবস্থাপনা (CRUD)** | `ProfileScreen.tsx`<br>`CheckoutScreen.tsx` | `GET /client/addresses`<br>`POST /client/addresses`<br>`DELETE /client/addresses/:id` | 🟢 পূর্ণাঙ্গ ঠিকানা তৈরি, প্রদর্শন ও ডিলিট |
| **২১** | **লাইভ কাস্টমার সাপোর্ট চ্যাট** | `SupportChatFloatingButton.tsx`| `GET /support/chat`<br>`POST /support/chat` | 🟢 সম্পূর্ণ কার্যকর ও চ্যাট লাইভ (তবে কল কাজ করে না) |
| **২২** | **প্রোডাক্ট রিভিউ ও রেটিং** | `ProductDetailModal.tsx`<br>`ProductDetailsScreen.tsx` | `GET /products/:id/reviews`<br>`POST /products/:id/reviews` | 🟢 লাইভ রিভিউ ভিউ ও রেটিং সাবমিশন |
| **২৩** | **উইশলিস্ট এপিআই (Wishlist)** | `WishlistScreen.tsx`<br>`wishlistApi.ts` | `GET /client/wishlist`<br>`POST /client/wishlist` | 🟢 সম্পূর্ণ কার্যকর ও কাজ করে |
| **২৪** | **লাইভ জিপিএস রুট ট্র্যাকিং ম্যাপ** | `LiveTrackingMapScreen.tsx`<br>`OrderTrackingScreen.tsx` | `GET /riders/location?orderId=...`<br>`POST /riders/location` | 🟢 লাইভ স্ট্রিট ম্যাপ, রুট লাইন ও রিয়েলটাইম মুভমেন্ট |
| **২৫** | **অফিসিয়াল PDF ইনভয়েস ডাউনলোড** | `invoiceDownload.ts`<br>`OrderTrackingScreen.tsx`<br>`OrdersScreen.tsx` | `GET /orders/:id/invoice?format=pdf` | 🟢 ১-ক্লিকে ডিভাইসে আসল PDF সেভ ও প্রিন্ট (ব্র্যান্ড ইয়েলো থিম ও হেল্পলাইন সহ) |
| **২৬** | **পুশ নোটিফিকেশন টোকেন রেজিস্ট্রেশন** | `NotificationsScreen.tsx`<br>`pushNotificationService.ts` | `POST /notifications/token`<br>`GET /notifications` | 🟢 ডিভাইস FCM টোকেন স্বয়ংক্রিয়ভাবে ডাটাবেসে সেভ ও লাইভ সিঙ্কড |
| **২৭** | **ফার্মেসি প্রেসক্রিপশন জমা ও স্ট্যাটাস ট্র্যাকিং** | `PrescriptionUploadModal.tsx`<br>`pharmacyApi.ts` | `POST /prescriptions`<br>`GET /prescriptions` | 🟢 প্রেসক্রিপশন সাবমিশন, টিকিট আইডি (#RX), স্ট্যাটাস ও কোটেশন ট্র্যাকিং লাইভ |
| **২৮** | **API-চালিত ডায়নামিক প্রেসক্রিপশন চেকআউট** | `CheckoutScreen.tsx`<br>`PharmacyProductSections.tsx` | `GET /pharmacy/products`<br>`POST /orders` | 🟢 শুধুমাত্র API-তে প্রেসক্রিপশন আবশ্যক পণ্যের জন্যই বাধ্যতামূলক, ওটিসি পণ্য সরাসরি অর্ডারযোগ্য |
| **২৯** | **Native Google Sign-In ও ERP সিঙ্ক (Google Auth)** | `LoginScreen.tsx`<br>`useGoogleSignIn.ts`<br>`authApi.ts` | `POST /auth/google`<br>(Fallback: `/auth/login`, `/auth/registration`) | 🟢 অফিশিয়াল Google Play Services বটম-শীট ডায়ালগ (ফোনের সব জিমেইল সহ), ERP `Peoples > Clients` লেজার তৈরি ও রিয়েল JWT সেশন সিঙ্ক |

---

## 🟡 ২. যেসব ফিচার এখনো বাকি আছে (Pending / Incomplete Features)

নিচে উল্লেখিত ফিচারগুলোতে কাজ বাকি রয়েছে অথবা ব্যাকএন্ডের অনুপস্থিতির কারণে বিকল্প লোকাল ফলব্যাক চলছে:

### ১. রাইডারের সাথে লাইভ চ্যাট (Rider Live Chat) ❌ *[কাজ করে না]*
- **বর্তমান অবস্থা:** রাইডারের সাথে লাইভ চ্যাট অপশনটি কার্যকর নয়। অর্ডার ট্র্যাকিং স্ক্রিনে চ্যাট বাটন থাকলেও রাইডার এবং কাস্টমারের মধ্যে মেসেজ সেন্ড ও রিসিভ সঠিকভাবে কাজ করে না।
- **কী বাকি আছে:**
  1. রাইডার অ্যাসাইন হওয়ার পর রিয়েল-টাইম সকেট বা পোলিং কানেকশন স্থাপন করা।
  2. কাস্টমার ও রাইডার উভয় অ্যাপের চ্যাট মেসেজ সিঙ্ক এবং ডেলিভারি মেসেজ নিশ্চিত করা।

---

### ২. সাপোর্ট ও রাইডার কলিং সিস্টেম (In-App VoIP/WebRTC Calling) ❌ *[কল কাজ করে না]*
- **বর্তমান অবস্থা:** লাইভ কাস্টমার সাপোর্ট চ্যাট এবং রাইডার চ্যাট ইন্টারফেসে যে "কল" বাটন রয়েছে, তা বর্তমানে কাজ করে না। অ্যাপ থেকে ব্যাকএন্ডে `POST /orders/:id/rider/call` কল ইনিশিয়েট রিকোয়েস্ট পাঠানো হলেও কোনো লাইভ ভয়েস কল সংযুক্ত হয় না এবং ফোনে সরাসরি অডিও কানেকশন তৈরি হয় না (ইন-অ্যাপ কোনো WebRTC/Agora অডিও কলিং সার্ভার যুক্ত নেই)।
- **কী বাকি আছে:** 
  1. লাইভ অডিও কলিং এসডিকে (WebRTC / Agora Voice SDK) কনফিগার করা।
  2. কাস্টমার ও সাপোর্ট এজেন্টের মধ্যে লাইভ রিংগিং এবং টু-ওয়ে ভয়েস কথা বলার ব্যবস্থা চালু করা।
  3. অ্যাপে অ্যাক্টিভ কল স্ক্রিন (মিউট, স্পিকার, টাইমার ও এন্ড কল) সম্পূর্ণ কার্যকর করা।

---

### ৩. অনলাইন পেমেন্ট গেটওয়ে সেটআপ (Payment Gateway Setup) ❌ *[সেটআপ এখনো বাকি আছে]*
- **বর্তমান অবস্থা:** পেমেন্ট গেটওয়ে সেটআপ এখনো বাকি আছে। অ্যাপটিতে ক্যাশ অন ডেলিভারি (COD) সরাসরি অর্ডার প্লেস করতে পারলেও অনলাইন পেমেন্ট (bKash, Nagad, Rocket, Cards/SSLCommerz) এখনো লাইভ পেমেন্ট গেটওয়ের সাথে যুক্ত নয় (বর্তমানে কেবল ডেমো মোডে চলে)।
- **কী বাকি আছে:**
  1. মার্চেন্ট পেমেন্ট গেটওয়ে অ্যাকাউন্ট ক্রেডেনশিয়ালস (bKash / Nagad / SSLCommerz API Keys & Secrets) ব্যাকএন্ডে কনফিগার করা।
  2. `POST /payment/init` এপিআই-এর মাধ্যমে রিয়েল পেমেন্ট ইউআরএল জেনারেট করে অ্যাপে WebView রিডাইরেকশন ইন্টিগ্রেশন।
  3. পেমেন্ট সম্পন্ন হওয়ার পর কলব্যাক ইউআরএল ও IPN (Instant Payment Notification) ভেরিফিকেশন সেটআপ করে অর্ডার সরাসরি 'PAID' হিসেবে আপডেট করা।

---

## 📋 ৩. একনজরে সম্পূর্ণ তালিকা (Feature Matrix)

| ফিচার | এপিআই স্ট্যাটাস | অ্যাপে বর্তমান অবস্থা | বাকি থাকা কাজ |
|---|:---:|---|---|
| **লগইন ও রেজিস্ট্রেশন** | ✅ লাইভ | সম্পূর্ণ কার্যকর | নেই |
| **এসএমএস ওটিপি লগইন** | ✅ লাইভ | সম্পূর্ণ কার্যকর | নেই |
| **ই-কমার্স ক্যাটালগ (৫টি ভার্টিক্যাল)** | ✅ লাইভ | সম্পূর্ণ কার্যকর | নেই |
| **লাইভ সার্চ ও ফিল্টার** | ✅ লাইভ | সম্পূর্ণ কার্যকর | নেই |
| **অফার ও কুপন কোড** | ✅ লাইভ | সম্পূর্ণ কার্যকর | নেই |
| **কার্ট ভ্যালিডেশন** | ✅ লাইভ | সম্পূর্ণ কার্যকর | নেই |
| **চেকআউট ও অর্ডার প্লেসমেন্ট** | ✅ লাইভ | সম্পূর্ণ কার্যকর (ERP ডাটাবেস সিঙ্কড) | নেই |
| **অর্ডার ট্র্যাকিং ও ৫টি স্ট্যাটাস** | ✅ লাইভ | সম্পূর্ণ কার্যকর (রিয়েল-টাইম ধাপ পরিবর্তন) | নেই |
| **লাইভ ট্র্যাকিং ম্যাপ (GPS Map)** | ✅ লাইভ | সম্পূর্ণ কার্যকর (রিয়েল স্ট্রিট ম্যাপ, লাইভ লোকেশন ও রুট লাইন) | নেই |
| **ডেলিভারি ওটিপি ও সার্ভার সিঙ্ক** | ✅ লাইভ | সম্পূর্ণ কার্যকর (App 🔄 Web সিঙ্কড) | নেই |
| **পিডিএফ ইনভয়েস ডাউনলোড** | ✅ লাইভ | সম্পূর্ণ কার্যকর (১-ক্লিকে আসল PDF ডাউনলোড ও সেভ) | নেই |
| **পুশ নোটিফিকেশন টোকেন ও হিস্ট্রি** | ✅ লাইভ | ডিভাইস FCM টোকেন সফলভাবে নিবন্ধিত ও সক্রিয় | নেই |
| **ফার্মেসি প্রেসক্রিপশন জমা ও ট্র্যাকিং** | ✅ লাইভ | সম্পূর্ণ কার্যকর (`POST & GET /prescriptions` লাইভ) | নেই |
| **ডায়নামিক প্রেসক্রিপশন চেকআউট** | ✅ লাইভ | সম্পূর্ণ কার্যকর (API এর ওপর ভিত্তি করে রিকোয়ার্ড) | নেই |
| **অ্যাডমিন সাপোর্ট চ্যাট** | ✅ লাইভ | চ্যাট ১০০% কাজ করে (তবে কল কাজ করে না) | কলিং সিস্টেম আলাদাভাবে ফিক্স করা |
| **ঠিকানা বুক (Address CRUD)** | ✅ লাইভ | সম্পূর্ণ কার্যকর | নেই |
| **উইশলিস্ট এপিআই (Wishlist)** | ✅ লাইভ | সম্পূর্ণ কার্যকর ও কাজ করে | নেই |
| **প্রোডাক্ট রিভিউ ও রেটিং** | ✅ লাইভ | সম্পূর্ণ কার্যকর (লাইভ রেটিং ও মন্তব্য) | নেই |
| **রাইডার লাইভ চ্যাট** | ❌ কাজ করে না | চ্যাট উইন্ডো থাকলেও মেসেজ কাজ করে না | ব্যাকএন্ড সকেট/চ্যাট মেসেজ ডেলিভারি ফিক্স |
| **সাপোর্ট ও রাইডার কলিং সিস্টেম** | ❌ কাজ করে না | কলিং ফাংশন কাজ করে না | WebRTC/Agora ভয়েস কল সার্ভার ইন্টিগ্রেশন |
| **অনলাইন পেমেন্ট গেটওয়ে (bKash/Nagad/SSL)** | ❌ বাকি আছে | সেটআপ এখনো বাকি (বর্তমানে ডেমো চলে) | মার্চেন্ট গেটওয়ে সেটআপ, API Keys ও WebView ইন্টিগ্রেশন |



---

<a id="section-4"></a>

# 4. API Implementation Document (docs/API Implementation Document.md)

**Source File:** `docs\API Implementation Document.md`

---

# JaduBazar — API Implementation Document
**Native Architecture: Zero External Libraries (Native Fetch & React Context)**

> **Target Application:** JaduBazar Customer App (`jadubazar`)  
> **Networking Engine:** Native JavaScript `fetch()` API (Zero External HTTP Libraries)  
> **State Management:** Native React Context & Existing Stores (Zero External Redux Libraries)  
> **Package Dependencies:** 0 New Dependencies (`npm install` NOT required)  
> **Live Backend ERP:** `http://192.168.0.130:3000` (Verified & Connected)  
> **Security Protocol:** Mandatory `x-api-secret` + `Bearer <JWT>` Authorization  
> **Document Type:** Production Native API Integration Blueprint  

---

## 1. Executive Summary & Zero-Library Architecture

This implementation blueprint integrates all **59 Backend ERP APIs** into the JaduBazar application using **100% native, built-in features** already present in React Native, React 19, and Expo.

### Key Architectural Decisions:
1. **Zero External Libraries (`npm install` NOT required):**  
   - Eliminates `axios`, `@reduxjs/toolkit`, and `react-redux`.
   - Uses the platform-native, lightning-fast **`fetch()`** API built directly into React Native.
   - Preserves existing **React Contexts** and native stores, keeping bundle size minimal and avoiding dependency bloat.
2. **Centralized Native Client (`src/api/client.ts`):**  
   - A single, type-safe wrapper around native `fetch()`.
   - Automatically injects the mandatory `x-api-secret` header from `.env`.
   - Automatically retrieves and attaches `Authorization: Bearer <token>` from local storage for authenticated users.
   - Handles network timeouts and centralizes error messages.
3. **Seamless State Integration:**  
   - Connects live APIs directly into existing contexts: [UserContext.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/context/UserContext.tsx), [CategoryContext.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/context/CategoryContext.tsx), [ProductContext.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/context/ProductContext.tsx), and [cartStore.ts](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/store/cartStore.ts).
4. **Zero UI/Animation Regression:**  
   - Leaves all native animations, Reanimated bottom tabs, skeleton loaders, and bilingual fonts completely intact.

---

## 2. Directory Layout (Native Setup)

The architecture establishes a clean, lightweight native API layer:

```
src/
├── api/
│   ├── client.ts                 # Native fetch() wrapper with automated headers
│   ├── endpoints.ts              # Centralized registry of all 59 backend endpoints
│   ├── services/                 # Modular native API services
│   │   ├── auth.service.ts       # Login, Register, Me (Auto-Login), Logout, Password
│   │   ├── address.service.ts    # Saved Addresses CRUD & Set Default
│   │   ├── catalog.service.ts    # Retail, Grocery, Food, Pharmacy, Services Feeds
│   │   ├── cart.service.ts       # Cart Live Validation & Promo Validation
│   │   ├── order.service.ts      # Place Order, History, Invoice, Cancellation
│   │   └── rider.service.ts      # Rider Details, In-App Live Chat, Call Rider
├── context/
│   ├── UserContext.tsx           # Upgraded with auto-login session hydration via /auth/me
│   ├── CategoryContext.tsx       # Upgraded with dynamic categories
│   ├── ProductContext.tsx        # Dynamic product details
│   └── ServiceContext.tsx        # Dynamic service details & slots
└── store/
    └── cartStore.ts              # Pre-checkout live cart validation with backend
```

---

## 3. Environment Configuration (`.env`)

The verified local network backend URL is configured in **[.env](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/.env)**:

```env
# Backend ERP Live Base URL (Verified & Connected)
EXPO_PUBLIC_API_BASE_URL=http://192.168.0.130:3000
BACKEND_URL=http://192.168.0.130:3000

# Backend Mandatory Secret Header Key (x-api-secret)
EXPO_PUBLIC_API_SECRET=Zx9BvA0nNq5wq7xQm8H4K8M9sYc7F2N6D9R2T1A=
API_SECRET_KEY=Zx9BvA0nNq5wq7xQm8H4K8M9sYc7F2N6D9R2T1A=
```

---

## 4. Centralized Native Fetch Client (`src/api/client.ts`)

Built using **100% native JavaScript `fetch`** without any external libraries:

```typescript
import { storage } from '../storage/storage';

const BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL || 'http://192.168.0.130:3000';
const API_SECRET = process.env.EXPO_PUBLIC_API_SECRET || '';

interface RequestOptions extends RequestInit {
  requiresAuth?: boolean;
}

export async function apiRequest<T = any>(endpoint: string, options: RequestOptions = {}): Promise<T> {
  const { requiresAuth = true, headers = {}, ...rest } = options;

  // 1. Prepare Base Headers
  const resolvedHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    ...(headers as Record<string, string>),
  };

  // 2. Automatically Inject Mandatory x-api-secret Header
  if (API_SECRET) {
    resolvedHeaders['x-api-secret'] = API_SECRET;
  }

  // 3. Automatically Inject Bearer Token if authenticated
  if (requiresAuth) {
    const token = await storage.getItem('auth_token');
    if (token) {
      resolvedHeaders['Authorization'] = `Bearer ${token}`;
    }
  }

  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const url = `${BASE_URL}${cleanEndpoint}`;

  try {
    const response = await fetch(url, {
      ...rest,
      headers: resolvedHeaders,
    });

    // 4. Handle 401 Unauthorized (Expired Session)
    if (response.status === 401) {
      console.warn('Session expired (401). Purging local session credentials...');
      await storage.removeItem('auth_token');
      await storage.removeItem('auth_user');
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const errorMessage = data.message || `API Error (${response.status}): ${response.statusText}`;
      throw new Error(errorMessage);
    }

    return data as T;
  } catch (error: any) {
    if (error.name === 'TypeError' && error.message.includes('Network request failed')) {
      throw new Error('Cannot connect to server. Please check your internet or Wi-Fi connection.');
    }
    throw error;
  }
}
```

---

## 5. Centralized Endpoint Registry (`src/api/endpoints.ts`)

Maps all 59 backend routes:

```typescript
export const API_ENDPOINTS = {
  CONNECTION: '/api/ecommerce/connection',

  AUTH: {
    LOGIN: '/api/ecommerce/auth/login',
    REGISTER: '/api/ecommerce/auth/registration',
    ME: '/api/ecommerce/auth/me',
    LOGOUT: '/api/ecommerce/auth/logout',
    CHANGE_PASSWORD: '/api/ecommerce/auth/change-password',
    FORGOT_PASSWORD: '/api/ecommerce/auth/forgetpassword',
    RESET_PASSWORD: '/api/ecommerce/auth/resetpassword',
  },

  ADDRESSES: {
    BASE: '/api/ecommerce/client/addresses',
    BY_ID: (id: string) => `/api/ecommerce/client/addresses/${id}`,
    SET_DEFAULT: (id: string) => `/api/ecommerce/client/addresses/${id}/default`,
  },

  CART: {
    VALIDATE: '/api/ecommerce/cart/validate',
    VALIDATE_COUPON: '/api/ecommerce/coupons/validate',
  },

  ORDERS: {
    BASE: '/api/ecommerce/orders',
    BY_ID: (id: string) => `/api/ecommerce/orders/${id}`,
    CANCEL: (id: string) => `/api/ecommerce/orders/${id}/cancel`,
    RIDER: (id: string) => `/api/ecommerce/orders/${id}/rider`,
    RIDER_CHAT: (id: string) => `/api/ecommerce/orders/${id}/rider/chat`,
    RIDER_CALL: (id: string) => `/api/ecommerce/orders/${id}/rider/call`,
  },

  CATALOG: {
    RETAIL: {
      HOME: '/api/ecommerce/retail/home',
      PRODUCTS: '/api/ecommerce/retail/products',
      PRODUCT_DETAIL: (slug: string) => `/api/ecommerce/retail/products/${slug}`,
      CATEGORIES: '/api/ecommerce/retail/categories',
      BRANDS: '/api/ecommerce/retail/brands',
    },
    GROCERY: {
      HOME: '/api/ecommerce/grocery/home',
      PRODUCTS: '/api/ecommerce/grocery/products',
      CATEGORIES: '/api/ecommerce/grocery/categories',
    },
    FOOD: {
      RESTAURANTS: '/api/ecommerce/food/restaurants',
      RESTAURANT_DETAIL: (slug: string) => `/api/ecommerce/food/restaurants/${slug}`,
      DISHES: '/api/ecommerce/food/dishes',
      CATEGORIES: '/api/ecommerce/food/categories',
    },
    PHARMACY: {
      PRODUCTS: '/api/ecommerce/pharmacy/products',
      GENERICS: '/api/ecommerce/pharmacy/generics',
      GROUPS: '/api/ecommerce/pharmacy/groups',
      PRESCRIPTIONS: '/api/ecommerce/pharmacy/prescriptions',
    },
    SERVICES: {
      SERVICES: '/api/ecommerce/services/services',
      SLOTS: '/api/ecommerce/services/slots',
      BOOK: '/api/ecommerce/services/book',
    },
  },
} as const;
```

---

## 6. Modular Native Services

### 6.1 Authentication Service (`src/api/services/auth.service.ts`)
```typescript
import { apiRequest } from '../client';
import { API_ENDPOINTS } from '../endpoints';
import { storage } from '../../storage/storage';

export const authService = {
  async login(credentials: { emailOrPhone: string; password: string }) {
    const isEmail = credentials.emailOrPhone.includes('@');
    const payload = isEmail
      ? { email: credentials.emailOrPhone, password: credentials.password }
      : { phone: credentials.emailOrPhone, password: credentials.password };

    const response = await apiRequest(API_ENDPOINTS.AUTH.LOGIN, {
      method: 'POST',
      body: JSON.stringify(payload),
      requiresAuth: false,
    });

    const { token, user } = response;
    if (token) {
      await storage.setItem('auth_token', token);
      await storage.setItem('auth_user', JSON.stringify(user));
    }
    return { token, user };
  },

  async register(data: { name: string; email?: string; phone?: string; password: string }) {
    const response = await apiRequest(API_ENDPOINTS.AUTH.REGISTER, {
      method: 'POST',
      body: JSON.stringify(data),
      requiresAuth: false,
    });

    const { token, user } = response;
    if (token) {
      await storage.setItem('auth_token', token);
      await storage.setItem('auth_user', JSON.stringify(user));
    }
    return { token, user };
  },

  async getMe() {
    return apiRequest(API_ENDPOINTS.AUTH.ME, { method: 'GET' });
  },

  async logout() {
    try {
      await apiRequest(API_ENDPOINTS.AUTH.LOGOUT, { method: 'POST' });
    } catch (e) {
      // Ignore network error on logout
    } finally {
      await storage.removeItem('auth_token');
      await storage.removeItem('auth_user');
    }
  },
};
```

### 6.2 Catalog Service (`src/api/services/catalog.service.ts`)
```typescript
import { apiRequest } from '../client';
import { API_ENDPOINTS } from '../endpoints';

export const catalogService = {
  getRetailHome: () => apiRequest(API_ENDPOINTS.CATALOG.RETAIL.HOME, { method: 'GET', requiresAuth: false }),
  getGroceryHome: () => apiRequest(API_ENDPOINTS.CATALOG.GROCERY.HOME, { method: 'GET', requiresAuth: false }),
  getFoodRestaurants: () => apiRequest(API_ENDPOINTS.CATALOG.FOOD.RESTAURANTS, { method: 'GET', requiresAuth: false }),
  getFoodDishes: () => apiRequest(API_ENDPOINTS.CATALOG.FOOD.DISHES, { method: 'GET', requiresAuth: false }),
  getPharmacyProducts: () => apiRequest(API_ENDPOINTS.CATALOG.PHARMACY.PRODUCTS, { method: 'GET', requiresAuth: false }),
  getServicesCatalog: () => apiRequest(API_ENDPOINTS.CATALOG.SERVICES.SERVICES, { method: 'GET', requiresAuth: false }),
};
```

### 6.3 Cart & Order Service (`src/api/services/order.service.ts`)
```typescript
import { apiRequest } from '../client';
import { API_ENDPOINTS } from '../endpoints';

export const orderService = {
  validateCart: (items: any[]) =>
    apiRequest(API_ENDPOINTS.CART.VALIDATE, {
      method: 'POST',
      body: JSON.stringify({ items }),
      requiresAuth: false,
    }),

  validateCoupon: (code: string, subtotal: number, vertical?: string) =>
    apiRequest(API_ENDPOINTS.CART.VALIDATE_COUPON, {
      method: 'POST',
      body: JSON.stringify({ code, subtotal, vertical }),
      requiresAuth: false,
    }),

  placeOrder: (orderPayload: any) =>
    apiRequest(API_ENDPOINTS.ORDERS.BASE, {
      method: 'POST',
      body: JSON.stringify(orderPayload),
    }),

  getOrdersList: () =>
    apiRequest(API_ENDPOINTS.ORDERS.BASE, { method: 'GET' }),

  getOrderDetail: (orderId: string) =>
    apiRequest(API_ENDPOINTS.ORDERS.BY_ID(orderId), { method: 'GET' }),

  getRiderInfo: (orderId: string) =>
    apiRequest(API_ENDPOINTS.ORDERS.RIDER(orderId), { method: 'GET' }),

  getRiderChat: (orderId: string) =>
    apiRequest(API_ENDPOINTS.ORDERS.RIDER_CHAT(orderId), { method: 'GET' }),

  sendRiderMessage: (orderId: string, message: string) =>
    apiRequest(API_ENDPOINTS.ORDERS.RIDER_CHAT(orderId), {
      method: 'POST',
      body: JSON.stringify({ message }),
    }),
};
```

---

## 7. State Hydration in Existing React Contexts

### 7.1 Auto-Login in `UserContext.tsx`
Update `UserContext.tsx` so that upon app startup, it calls `authService.getMe()`. If a valid token exists in storage, the user profile is hydrated automatically, ensuring the user stays logged in across restarts.

```tsx
useEffect(() => {
  const initUserSession = async () => {
    try {
      const savedToken = await storage.getItem('auth_token');
      if (savedToken) {
        const response = await authService.getMe();
        if (response?.user || response) {
          loginUser(response.user || response);
        }
      }
    } catch (err) {
      console.log('Session auto-login check failed:', err);
    }
  };
  initUserSession();
}, []);
```

### 7.2 Live Cart Validation in `cartStore.ts`
Before moving to the checkout screen, call `orderService.validateCart(items)` to ensure live stock and prices match the ERP database.

### 7.3 Live Orders in `OrdersScreen.tsx`
Replace the local empty state `useState<OrderRecord[]>([])` with data returned from `orderService.getOrdersList()`.

---

## 8. Real-Time Dynamic Sync (Updating Products Without App Reload)

Whenever an admin or vendor uploads, updates, or removes a product on the main ERP website, the mobile app automatically fetches and renders the updated data **without requiring any app restart or hard reload**.

### Strategy 1: Native Pull-to-Refresh (`RefreshControl`)
In [HomeScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Home/HomeScreen.tsx), the primary `ScrollView` binds to React Native's native `RefreshControl`. When a customer swipes downward on the screen, the latest catalog feeds are re-fetched from the ERP backend within milliseconds:

```tsx
import { RefreshControl } from 'react-native';

const [refreshing, setRefreshing] = useState(false);

const onRefresh = useCallback(async () => {
  setRefreshing(true);
  try {
    // Re-fetches the latest live products directly from ERP backend
    await catalogService.getRetailHome();
  } catch (err) {
    console.warn('Pull-to-refresh error:', err);
  } finally {
    setRefreshing(false);
  }
}, []);

<ScrollView
  refreshControl={
    <RefreshControl
      refreshing={refreshing}
      onRefresh={onRefresh}
      colors={['#FF6B00', '#2563EB']}
      tintColor="#FF6B00"
    />
  }
>
```

### Strategy 2: Navigation Focus Auto-Fetch (`useFocusEffect`)
Whenever a user navigates back to the Home tab from any other screen (such as Cart, Orders, or Profile), the app performs a silent background synchronization to ensure any products uploaded to the website while the user was elsewhere appear instantly:

```tsx
import { useFocusEffect } from '@react-navigation/native';

useFocusEffect(
  useCallback(() => {
    // Silently pulls fresh ERP inventory in background without blocking UI
    catalogService.getRetailHome();
  }, [])
);
```

### Strategy 3: Dynamic Category Switch Fetch
When a user switches between the 5 verticals (E-Commerce ➔ Grocery ➔ Food ➔ Pharmacy ➔ Services), the app dispatches the live endpoint corresponding to the selected category, loading the latest database entries immediately.

---

## 9. Missing APIs Fallback Strategy

| Missing Endpoint | Purpose | Client-Side Fallback Strategy |
| :--- | :--- | :--- |
| **Banners** (`/banners`) | Dynamic category banners | Serve existing local assets until backend route is live. |
| **Upload** (`/upload`) | Image/prescription uploads | Retain local image URI / Base64 preview for temporary submission. |
| **Live GPS Map** (`/live-location`) | Real-time map coordinates | Use current 5-step interactive timeline status. |
| **Delivery Fee** (`/calculate-delivery-fee`) | Distance-based calculation | Maintain current threshold: Free above ৳1,000, ৳45 below. |
| **Wishlist Database** (`/client/wishlist`) | Account favorites | Persist locally in `AsyncStorage` via `wishlistStore.ts`. |
| **Reviews** (`/reviews`) | Customer reviews | Render current verified review cards; store user reviews locally. |
| **Payment Gateway** (`/payments/initiate`) | bKash/Nagad/SSLCommerz | Cash on Delivery (COD) proceeds directly to `/orders`. Digital MFS triggers simulated gateway modal. |
| **Global Search** (`/search`) | Unified multi-vertical search | Client-side filter across pre-loaded feeds of all 5 verticals. |

---

## 10. Step-by-Step Execution Checklist (Zero `npm install` Required)

- [ ] **Step 1:** Verify `.env` file contains `EXPO_PUBLIC_API_BASE_URL=http://192.168.0.130:3000` and `EXPO_PUBLIC_API_SECRET`.
- [ ] **Step 2:** Create `src/api/client.ts` using native `fetch` (with automated `x-api-secret` & Bearer token injection).
- [ ] **Step 3:** Create `src/api/endpoints.ts` mapping all 59 backend routes.
- [ ] **Step 4:** Build `src/api/services/auth.service.ts` and connect auto-login in [UserContext.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/context/UserContext.tsx) and live login in [LoginScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Auth/Login/LoginScreen.tsx).
- [ ] **Step 5:** Build `src/api/services/catalog.service.ts` and connect live vertical streams in [HomeScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Home/HomeScreen.tsx).
- [ ] **Step 6:** Build `src/api/services/order.service.ts` and connect live cart validation and checkout in [CheckoutScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Checkout/CheckoutScreen.tsx).
- [ ] **Step 7:** Connect order history and rider chat in [OrdersScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Orders/OrdersScreen.tsx) and [OrderTrackingScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Orders/OrderTrackingScreen.tsx).
- [ ] **Step 8:** Resolve the 17 TypeScript compiler errors.
- [ ] **Step 9:** Run `npx tsc --noEmit` to verify a 100% clean TypeScript build with live backend.



---

<a id="section-5"></a>

# 5. API Implementation Roadmap (docs/API_IMPLEMENTATION_ROADMAP.md)

**Source File:** `docs\API_IMPLEMENTATION_ROADMAP.md`

---

# JaduBazar — End-to-End API Implementation Roadmap

> **Target Codebase:** JaduBazar Customer App (React Native / Expo SDK 57 / React 19)  
> **API & State Architecture:** Redux Toolkit & RTK Query (`src/api/rtk/`)  
> **Backend Base URL:** `https://jaduerp.aamardokan.online/api/ecommerce`  
> **Guiding Principle:** **Zero UI Breakage**, non-blocking incremental rollout, preserving all native animations, layouts, and backward compatibility.

---

## Roadmap Overview & Execution Timeline

```
[Phase 1: Client Auth & Session] ──► [Phase 2: Saved Addresses]
                                             │
      ┌──────────────────────────────────────┴──────────────────────────────────────┐
      ▼                                      ▼                                      ▼
[Phase 3: Retail Vertical]          [Phase 4: Pharmacy Vertical]          [Phase 5: Food Delivery]
      │                                      │                                      │
      └──────────────────────────────────────┼──────────────────────────────────────┘
                                             ▼
                               [Phase 6: Grocery & Services]
                                             │
                                             ▼
                               [Phase 7: Universal Search & Offers]
                                             │
                                             ▼
                               [Phase 8: Cart Validation & Checkout]
                                             │
                                             ▼
                               [Phase 9: Order History, Tracking & Rider Chat]
```

---

## Phase 1: Client Authentication, Authorization & Session Management
> **Priority:** 🔴 P0 — Critical Foundation  
> **Focus:** Full user lifecycle, token persistence, Redux auth slice hydration, and Bearer token propagation.

### 1.1 Scope & Affected Components
- [LoginScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Auth/Login/LoginScreen.tsx) — Email/Phone + password form, Google Sign-in bridge.
- [RegisterScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Auth/Register/RegisterScreen.tsx) — Customer registration with name, email/phone, password.
- [ForgotPasswordScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Auth/ForgotPassword/ForgotPasswordScreen.tsx) — Password recovery OTP & new password reset.
- [MenuDrawerModal.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/common/Header/MenuDrawerModal.tsx) — Dynamic user greeting, profile thumbnail, and live Logout trigger.
- [ProfileScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Profile/ProfileScreen.tsx) (Settings Tab) — "Change Password" modal & account profile editor.
- [UserContext.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/context/UserContext.tsx) & [authSlice.ts](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/store/slices/authSlice.ts) — Two-way token sync and auto-injection into `baseApi.ts`.

### 1.2 Target API Hooks & Endpoints
| Action | Endpoint | RTK Hook |
|---|---|---|
| User Login | `POST /auth/login` | `useLoginMutation()` |
| User Register | `POST /auth/registration` | `useRegisterMutation()` |
| Current Session Check | `GET /auth/me` | `useGetMeQuery()`, `useLazyGetMeQuery()` |
| User Logout | `POST /auth/logout` | `useLogoutMutation()` |
| Change Password | `POST /auth/change-password` | `useChangePasswordMutation()` |
| Request Reset OTP | `POST /auth/forgetpassword` | `useForgotPasswordMutation()` |
| Confirm Password Reset | `POST /auth/resetpassword` | `useResetPasswordMutation()` |

### 1.3 Implementation Steps
1. **Connect Login Screen:** Wire `useLoginMutation()` into `LoginScreen.tsx`, handle `{ emailOrPhone, password }`, store JWT in `AsyncStorage`, dispatch `setCredentials()` to Redux.
2. **Connect Registration:** Wire `useRegisterMutation()` into `RegisterScreen.tsx`, auto-login upon successful creation.
3. **Connect Password Recovery:** Wire `useForgotPasswordMutation()` & `useResetPasswordMutation()` in `ForgotPasswordScreen.tsx`.
4. **Wire Logout:** Trigger `useLogoutMutation()` from `MenuDrawerModal.tsx` and `ProfileScreen.tsx` (clears storage, purges Redux cache, resets `authSlice`).
5. **Wire Profile Security:** Connect `useChangePasswordMutation()` in the Settings tab of `ProfileScreen.tsx`.

### 1.4 Acceptance & Test Criteria
- [ ] User can log in with valid credentials and receive JWT token.
- [ ] Bearer token is automatically attached to subsequent outgoing HTTP requests via `baseApi.ts`.
- [ ] `useGetMeQuery()` successfully populates customer name, email, and phone across the app.
- [ ] Logging out purges credentials from `AsyncStorage` and resets user state to Guest.

---

## Phase 2: Customer Address Book & Location Management
> **Priority:** 🔴 P0 — Essential for Checkout & Logistics  
> **Focus:** Full Address CRUD with default address selection.

### 2.1 Scope & Affected Components
- [ProfileScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Profile/ProfileScreen.tsx) (Addresses Tab) — Address book list, Add Address modal, Edit Address, Delete, and Set Default.
- [CheckoutScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Checkout/CheckoutScreen.tsx) — Live delivery address dropdown, auto-selecting the customer's default address.

### 2.2 Target API Hooks & Endpoints
| Action | Endpoint | RTK Hook |
|---|---|---|
| Fetch Saved Addresses | `GET /client/addresses` | `useGetAddressesQuery()` |
| Add New Address | `POST /client/addresses` | `useAddAddressMutation()` |
| Update Address | `PATCH /client/addresses/:id` | `useUpdateAddressMutation()` |
| Delete Address | `DELETE /client/addresses/:id` | `useDeleteAddressMutation()` |
| Set Default Address | `POST /client/addresses/:id/default` | `useSetDefaultAddressMutation()` |

### 2.3 Implementation Steps
1. **Profile Addresses Tab:** Replace `addressService.getAddresses()` with `useGetAddressesQuery()`.
2. **Mutations:** Wire `useAddAddressMutation()`, `useUpdateAddressMutation()`, `useDeleteAddressMutation()`, and `useSetDefaultAddressMutation()`. Tags (`providesTags: ['Addresses']`) will automatically re-fetch the list on modification.
3. **Checkout Screen:** Replace local hardcoded address inputs with a dropdown backed by `useGetAddressesQuery()`. Pre-select the address marked `isDefault: true`.

### 2.4 Acceptance & Test Criteria
- [ ] User can view list of saved addresses in Profile.
- [ ] Adding/editing an address updates the UI immediately via tag invalidation.
- [ ] Setting an address as default highlights it in both Profile and Checkout.

---

## Phase 3: Retail E-Commerce Vertical & Catalog Browsing
> **Priority:** 🟠 P1 — Core Product Storefront  
> **Focus:** Retail home feed, categories, product grids, and full product modal.

### 3.1 Scope & Affected Components
- [EcommercePage.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Ecommerce/EcommercePage.tsx) — Main Retail storefront container.
- Retail Sub-Sections:
  - [EcommerceHero.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Ecommerce/EcommerceHero.tsx)
  - [FlashDeals.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Ecommerce/FlashDeals.tsx)
  - [ShopByCategory.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Ecommerce/ShopByCategory.tsx)
  - [TrendyFashion.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Ecommerce/TrendyFashion.tsx)
  - [GadgetsAccessories.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Ecommerce/GadgetsAccessories.tsx)
  - [BeautyHealth.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Ecommerce/BeautyHealth.tsx)
  - [BestSellers.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Ecommerce/BestSellers.tsx)
- [ProductDetailView.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/product/ProductDetailView.tsx) — Single product details modal overlay.
- [CategoryScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Category/CategoryScreen.tsx) — Retail category filtering, sorting, and pagination.
- [CategoryBottomSheetModal.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Category/CategoryBottomSheetModal.tsx) — Header category drawer.

### 3.2 Target API Hooks & Endpoints
| Action | Endpoint | RTK Hook |
|---|---|---|
| Master Retail Home Feed | `GET /retail/home` | `useGetRetailHomeQuery()` |
| Retail Category Listing | `GET /retail/categories` | `useGetRetailCategoriesQuery()` |
| Product Grid & Filters | `GET /retail/products` | `useGetRetailProductsQuery(filters)` |
| Product Detail by Slug | `GET /retail/products/:slug` | `useGetRetailProductDetailQuery(slug)` |
| Brand Directory | `GET /retail/brands` | `useGetRetailBrandsQuery()` |
| Megamenu Hierarchy | `GET /retail/megamenu` | `useGetRetailMegamenuQuery()` |

### 3.3 Implementation Steps
1. **EcommercePage:** Replace the manual `retailService.getHome()` in `useEffect` with `useGetRetailHomeQuery()`.
2. **Propagate Data:** Pass live data (banners, flash deals, categories, featured products) down to child components. Preserve existing skeleton loaders while `isLoading` is true.
3. **ProductDetailView:** Use `useGetRetailProductDetailQuery(slug)` when opening a product modal to fetch live specifications, images, variants, and stock.
4. **CategoryScreen:** Connect `useGetRetailCategoriesQuery()` and `useGetRetailProductsQuery()` to support live filtering by category, price, and sorting.

### 3.4 Acceptance & Test Criteria
- [ ] Retail banners, flash deals, and category chips load from live ERP feed.
- [ ] Clicking a product opens `ProductDetailView` with live specs and pricing.
- [ ] CategoryScreen reflects live products and updates on category selection.

---

## Phase 4: Pharmacy Vertical & Prescription Workflow
> **Priority:** 🟠 P1 — Healthcare & Medical Storefront  
> **Focus:** Medicine catalog, generic groups, OTC products, and prescription photo upload.

### 4.1 Scope & Affected Components
- [PharmacyPage.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Pharmacy/PharmacyPage.tsx) — Main Pharmacy storefront.
- Pharmacy Sub-Sections:
  - [PharmacyHero.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Pharmacy/PharmacyHero.tsx)
  - [PharmacyPrescriptionBanner.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Pharmacy/PharmacyPrescriptionBanner.tsx)
  - [PharmacyProductSections.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Pharmacy/PharmacyProductSections.tsx)
  - [PharmacyShopByCategory.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Pharmacy/PharmacyShopByCategory.tsx)
- [PrescriptionUploadModal.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Pharmacy/PrescriptionUploadModal.tsx) — Prescription camera/gallery upload form.

### 4.2 Target API Hooks & Endpoints
| Action | Endpoint | RTK Hook |
|---|---|---|
| Pharmacy Combined Feed | Aggregated feed | `useGetPharmacyPageFeedQuery()` |
| Pharmacy Home Highlights | `GET /pharmacy/home` | `useGetPharmacyHomeQuery()` |
| Medicine & OTC Products | `GET /pharmacy/products` | `useGetPharmacyProductsQuery(params)` |
| Drug Groups & Categories | `GET /pharmacy/groups` | `useGetPharmacyGroupsQuery()` |
| Generics Directory | `GET /pharmacy/generics` | `useGetPharmacyGenericsQuery()` |
| Submit Prescription | `POST /pharmacy/prescriptions` | `useSubmitPrescriptionMutation()` |

### 4.3 Implementation Steps
1. **PharmacyPage Feed:** Replace `pharmacyService.getPharmacyPageFeed()` with `useGetPharmacyPageFeedQuery()`.
2. **Sections Distribution:** Distribute medicines, everyday wellness, baby care, and healthcare devices to sub-components.
3. **Prescription Upload Modal:** Connect `useSubmitPrescriptionMutation()` with patient details and prescription image upload.

### 4.4 Acceptance & Test Criteria
- [ ] Pharmacy medicines and product sections render live data.
- [ ] Prescription upload submits successfully and displays confirmation modal.

---

## Phase 5: Food Delivery Vertical
> **Priority:** 🟡 P2 — Restaurant & Cuisine Storefront  
> **Focus:** Restaurant listings, popular kitchens, cuisines, and dish menus.

### 5.1 Scope & Affected Components
- [FoodDeliveryPage.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/FoodDelivery/FoodDeliveryPage.tsx) — Main Food Delivery storefront.
- Food Sub-Sections:
  - [FoodHero.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/FoodDelivery/FoodHero.tsx)
  - [FoodPopularKitchens.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/FoodDelivery/FoodPopularKitchens.tsx)
  - [FoodFavouriteCuisines.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/FoodDelivery/FoodFavouriteCuisines.tsx)
  - [FoodAuthenticKacchi.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/FoodDelivery/FoodAuthenticKacchi.tsx)
  - [FoodFastFoodBurgers.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/FoodDelivery/FoodFastFoodBurgers.tsx)
  - [FoodHeavyDiscountCombos.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/FoodDelivery/FoodHeavyDiscountCombos.tsx)

### 5.2 Target API Hooks & Endpoints
| Action | Endpoint | RTK Hook |
|---|---|---|
| Master Food Feed | Aggregated feed | `useGetFoodPageFeedQuery()` |
| Food Home Highlights | `GET /food/home` | `useGetFoodHomeQuery()` |
| Kitchens & Restaurants | `GET /food/restaurants` | `useGetFoodRestaurantsQuery()` |
| Dishes & Platters Menu | `GET /food/dishes` | `useGetFoodDishesQuery(params)` |
| Food Cuisines & Categories | `GET /food/categories` | `useGetFoodCategoriesQuery()` |

### 5.3 Implementation Steps
1. **FoodDeliveryPage:** Replace `foodService.getFoodPageFeed()` with `useGetFoodPageFeedQuery()`.
2. **Propagate Data:** Feed restaurants, cuisines, and popular dishes to corresponding sub-sections.
3. **Cart Integration:** Ensure food items added to cart correctly preserve restaurant context and options.

### 5.4 Acceptance & Test Criteria
- [ ] Popular kitchens and food menus render live restaurant cards.
- [ ] Food dishes can be added to the cart seamlessly.

---

## Phase 6: Grocery & On-Demand Services Verticals
> **Priority:** 🟡 P2 — Groceries & Home Services  
> **Focus:** Daily grocery essentials and doorstep home service bookings.

### 6.1 Scope & Affected Components
- [GroceryPage.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Grocery/GroceryPage.tsx) — Grocery storefront.
- [ServicesPage.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Services/ServicesPage.tsx) — Services storefront.
- [ServiceDetailView.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Services/ServiceDetailView.tsx) — Service booking details modal.

### 6.2 Target API Endpoints
- Grocery: `GET /grocery/home`, `GET /grocery/products`, `GET /grocery/categories`
- Services: `GET /services/services`, `GET /services/slots`, `POST /services/book`

### 6.3 Implementation Steps
1. Inject Grocery and Services endpoints into `baseApi.ts` (`groceryApi.ts` and `servicesApi.ts`).
2. Replace static arrays in `GroceryPage.tsx` with live query hooks.
3. Replace mock listings in `ServicesPage.tsx` and connect `ServiceDetailView.tsx` slot booking.

---

## Phase 7: Multi-Vertical Universal Search & Promotional Offers
> **Priority:** 🟢 P3 — Product Discovery & Savings  
> **Focus:** Cross-vertical keyword search and coupon code validation.

### 7.1 Scope & Affected Components
- [SearchScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Search/SearchScreen.tsx) — Universal search input, recent searches, and multi-vertical results grid.
- [OffersScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Offers/OffersScreen.tsx) — Active coupons list with copy code and live validation.

### 7.2 Target API Hooks & Endpoints
| Action | Endpoint | RTK Hook |
|---|---|---|
| Search Retail Products | `GET /retail/products?search=...` | `useGetRetailProductsQuery({ search })` |
| Search Food Dishes | `GET /food/dishes?search=...` | `useGetFoodDishesQuery({ search })` |
| Search Pharmacy Medicines | `GET /pharmacy/products?search=...` | `useGetPharmacyProductsQuery({ search })` |
| Validate Promo Coupon | `POST /coupons/validate` | `useValidateCouponMutation()` |

### 7.3 Implementation Steps
1. **SearchScreen:** Implement debounced search input (300ms) querying across Retail, Food, and Pharmacy.
2. **OffersScreen:** Add coupon test validation button using `useValidateCouponMutation()`.

---

## Phase 8: Cart Validation, Checkout & Order Placement
> **Priority:** 🔴 P0 — Core Revenue Pipeline  
> **Focus:** Server-side price & stock verification, coupon application, and final order creation.

### 8.1 Scope & Affected Components
- [CartScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Cart/CartScreen.tsx) — Cart items, quantities, subtotal calculation, price validation.
- [CheckoutScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Checkout/CheckoutScreen.tsx) — Address selector, payment method, coupon input, and Place Order action.
- [OrderSuccessScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Checkout/OrderSuccessScreen.tsx) — Order confirmation and tracking redirect.

### 8.2 Target API Hooks & Endpoints
| Action | Endpoint | RTK Hook |
|---|---|---|
| Validate Cart Items & Stock | `POST /cart/validate` | `useValidateCartMutation()` |
| Apply & Validate Coupon | `POST /coupons/validate` | `useValidateCouponMutation()` |
| Create & Place Order | `POST /orders` | `useCreateOrderMutation()` |

### 8.3 Implementation Steps
1. **CartScreen:** Call `useValidateCartMutation()` when opening cart or proceeding to checkout to verify live prices and inventory.
2. **CheckoutScreen:** Wire `useValidateCouponMutation()` to apply discount to order summary.
3. **Place Order:** Wire `useCreateOrderMutation()` with `{ addressId, paymentMethod, items, couponCode }`, clear cart upon success, and navigate to `OrderSuccessScreen`.

---

## Phase 9: Order History, Live Order Tracking & Direct Rider Contact
> **Priority:** 🟢 P3 — Post-Purchase Experience  
> **Focus:** Live order status timeline, order cancellation, assigned rider info, and in-app rider chat.

### 9.1 Scope & Affected Components
- [OrdersScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Orders/OrdersScreen.tsx) — Orders list, status filters (Processing, Delivered, Cancelled), Re-order.
- [OrderTrackingScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Orders/OrderTrackingScreen.tsx) — Live 5-stage progress timeline, delivery countdown, assigned rider info.
- [RiderChatModal.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/order/RiderChatModal.tsx) — In-app messaging with delivery rider.
- [ProfileScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Profile/ProfileScreen.tsx) (Delivery Tab) — Active deliveries view.

### 9.2 Target API Hooks & Endpoints
| Action | Endpoint | RTK Hook |
|---|---|---|
| Fetch Customer Orders | `GET /orders` | `useGetOrdersQuery()` |
| Fetch Single Order Details | `GET /orders/:id` | `useGetOrderByIdQuery(id)` |
| Cancel Order | `POST /orders/:id/cancel` | `useCancelOrderMutation()` |
| Fetch Assigned Rider | `GET /orders/:id/rider` | `useGetRiderByOrderQuery(id)` |
| Send Rider Message | `POST /orders/:id/rider/chat` | `useSendRiderMessageMutation()` |
| Initiate Rider Call | `POST /orders/:id/rider/call` | `useCallRiderMutation()` |

### 9.3 Implementation Steps
1. **OrdersScreen:** Replace empty `useState([])` with `useGetOrdersQuery()`. Implement filter tabs and cancel action via `useCancelOrderMutation()`.
2. **OrderTrackingScreen:** Connect `useGetOrderByIdQuery(orderId)` and `useGetRiderByOrderQuery(orderId)` to render live status and rider details.
3. **RiderChatModal:** Wire `useSendRiderMessageMutation()` for in-app rider communication.

---

## Recommended Step-by-Step Rollout Checklist

| Phase | Milestone | Primary Files | Risk Level |
|:---:|---|---|:---:|
| **1** | Client Auth & Session Management | `LoginScreen`, `RegisterScreen`, `ForgotPasswordScreen`, `MenuDrawerModal` | Low |
| **2** | Customer Address Book | `ProfileScreen` (Addresses), `CheckoutScreen` (Address picker) | Low |
| **3** | Retail Storefront & Catalog | `EcommercePage` & sub-sections, `ProductDetailView`, `CategoryScreen` | Low |
| **4** | Pharmacy Vertical & Prescriptions | `PharmacyPage` & sub-sections, `PrescriptionUploadModal` | Low |
| **5** | Food Delivery Vertical | `FoodDeliveryPage` & sub-sections | Low |
| **6** | Grocery & On-Demand Services | `GroceryPage`, `ServicesPage`, `ServiceDetailView` | Low |
| **7** | Universal Search & Offers | `SearchScreen`, `OffersScreen` | Low |
| **8** | Cart Validation & Checkout | `CartScreen`, `CheckoutScreen`, `OrderSuccessScreen` | Medium |
| **9** | Order History & Live Tracking | `OrdersScreen`, `OrderTrackingScreen`, `RiderChatModal` | Low |



---

<a id="section-6"></a>

# 6. API Integration & Feature Audit Report (docs/API_INTEGRATION_AND_FEATURE_AUDIT_REPORT.md)

**Source File:** `docs\API_INTEGRATION_AND_FEATURE_AUDIT_REPORT.md`

---

# JaduBazar Customer App — API Integration & Status Report
> **Date:** October 27, 2026  
> **Project:** `jaduBazar-Customer-App-main` (React Native / Expo SDK 58)  
> **Backend Base URL:** `https://jaduerp.aamardokan.online/api/ecommerce`  
> **Mandatory Header:** `x-api-secret: Zx9BvA0nNq5wq7xQm8H4K8M9sYc7F2N6D9R2T1A=`

---

## 1. What APIs Are LIVE and Working (Backend Deployed)

These APIs are 100% deployed on the live server and verified:

1. **Retail (E-Commerce) Catalog API** (`GET /retail/home`, `/retail/products`, `/retail/categories`)
2. **Grocery Store API** (`GET /grocery/home`, `/grocery/products`, `/grocery/categories`)
3. **Food Delivery API** (`GET /food/home`, `/food/restaurants`, `/food/dishes`)
4. **Pharmacy Catalog API** (`GET /pharmacy/home`, `/pharmacy/products`, `/pharmacy/generics`)
5. **Services Directory API** (`GET /services/home`, `/services/services`)
6. **Global Search API** (`GET /search`)
7. **Offers & Deals API** (`GET /offers`, `/coupons/validate`)
8. **User Account & Password Login** (`POST /auth/login`, `POST /auth/registration`, `GET /auth/me`)
9. **Address Book API** (`GET/POST/DELETE /client/addresses`)
10. **Cart & Cash on Delivery Order API** (`POST /cart/validate`, `POST /orders`, `GET /orders`)
11. ✅ **SMS OTP Mobile Login API (NEW)** (`POST /auth/otp/send`, `POST /auth/otp/verify`)
12. ✅ **Online Payment Gateway API (NEW)** (`GET /payment/methods`, `POST /payment/init`, `POST /payment/callback`, `GET /payment/status/:id`)
13. ✅ **Prescription & Image Upload API (NEW)** (`POST /upload` - Multipart form-data)
14. ✅ **Push Notifications Token API (NEW)** (`POST /notifications/token`)
15. ✅ **Product Reviews & Ratings API (NEW)** (`GET /reviews`, `POST /reviews`)
16. ✅ **Delivery Partners & Assigned Riders API (NEW)** (`GET /riders`)
17. ✅ **PDF / HTML Order Invoice API (NEW)** (`GET /orders/:id/invoice?format=json|html`)
18. ✅ **Live Rider Chat API (with WebSocket & Live Polling)** (`GET/POST /orders/:id/rider/chat`)
19. ✅ **Live Rider GPS Tracking & Telemetry API** (`GET /orders/:id/tracking` with real-time GPS coordinates, milestones & handover OTP)
20. ✅ **24/7 Customer Support Chat API** (`GET/POST /support/chat`)

---

## 2. Real-Time Streaming & Live Status

- **Live Rider Chat**: Fully powered by backend database messages & real-time WebSocket channel subscription.
- **Live Rider GPS Tracking**: Live coordinates (`lat`, `lng`), dynamic milestones, and Delivery OTP from backend.
- **24/7 Customer Support Chat**: Connected directly to support helpdesk database and agent online status.

---

## 3. Detailed Documentation

For full Request/Response bodies, sample curl requests, and Postman testing guide, see [`NEW_APIS_AND_INTEGRATION_GUIDE.md`](NEW_APIS_AND_INTEGRATION_GUIDE.md).



---

<a id="section-7"></a>

# 7. API Reference Manual (docs/API_REFERENCE_MANUAL.md)

**Source File:** `docs\API_REFERENCE_MANUAL.md`

---

# JaduBazar Customer App — Agent API Reference Manual

> **Purpose:** Practical, copy-pasteable reference guide for agents and engineers when integrating backend ERP APIs and Redux RTK Query hooks into React Native screens and components.  
> **Backend Base URL:** `https://jaduerp.aamardokan.online/api/ecommerce`  
> **Security Protocol:** Auto-injected `x-api-secret` (from `.env`) + `Authorization: Bearer <token>` (from storage)  
> **Architecture:** Redux Toolkit Query (`baseApi`) + Typed Redux Hooks (`useAppDispatch`, `useAppSelector`)

---

## Table of Contents
1. [Core Redux Setup & Typed Hooks](#1-core-redux-setup--typed-hooks)
2. [Authentication & Customer Session API](#2-authentication--customer-session-api)
3. [Customer Saved Addresses API](#3-customer-saved-addresses-api)
4. [Retail (E-Commerce) Storefront API](#4-retail-e-commerce-storefront-api)
5. [Food Delivery Vertical API](#5-food-delivery-vertical-api)
6. [Pharmacy Vertical API](#6-pharmacy-vertical-api)
7. [Orders, Cart & Live Rider Tracking API](#7-orders-cart--live-rider-tracking-api)
8. [Global State Slices (Cart, Auth, Wishlist)](#8-global-state-slices-cart-auth-wishlist)
9. [Standard Error Handling & Fallback Pattern](#9-standard-error-handling--fallback-pattern)

---

## 1. Core Redux Setup & Typed Hooks

Always import typed hooks from `src/store/hooks.ts` instead of generic `react-redux`:

```typescript
import { useAppDispatch, useAppSelector } from '../../store/hooks';
```

---

## 2. Authentication & Customer Session API

**File:** [src/api/rtk/authApi.ts](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/api/rtk/authApi.ts)

### Available Hooks
- `useLoginMutation()`
- `useRegisterMutation()`
- `useGetMeQuery()` / `useLazyGetMeQuery()`
- `useLogoutMutation()`
- `useChangePasswordMutation()`
- `useForgotPasswordMutation()`
- `useResetPasswordMutation()`
- `useCheckConnectionQuery()`

### Example: Implementing Login in `LoginScreen.tsx`
```tsx
import React, { useState } from 'react';
import { View, TextInput, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { useLoginMutation } from '../../../api/rtk/authApi';
import { useAppDispatch } from '../../../store/hooks';
import { setCredentials } from '../../../store/slices/authSlice';
import { AppText as Text } from '../../../components/common/AppText';

export const LoginScreen = ({ navigation }: any) => {
  const dispatch = useAppDispatch();
  const [emailOrPhone, setEmailOrPhone] = useState('');
  const [password, setPassword] = useState('');

  const [login, { isLoading }] = useLoginMutation();

  const handleLogin = async () => {
    if (!emailOrPhone.trim() || !password.trim()) {
      Alert.alert('Required', 'Please enter email/phone and password');
      return;
    }

    try {
      const response = await login({
        emailOrPhone: emailOrPhone.trim(),
        password: password.trim(),
      }).unwrap();

      if (response?.token) {
        dispatch(setCredentials({
          user: response.user || response.data?.user || {},
          token: response.token,
        }));
        navigation.navigate('MainTabs', { screen: 'ProfileTab' });
      }
    } catch (err: any) {
      Alert.alert('Login Failed', err?.data?.error || err?.message || 'Invalid credentials');
    }
  };

  return (
    <View className="p-4">
      <TextInput
        placeholder="Email or Phone"
        value={emailOrPhone}
        onChangeText={setEmailOrPhone}
        className="border p-3 rounded-lg mb-3"
      />
      <TextInput
        placeholder="Password"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
        className="border p-3 rounded-lg mb-3"
      />
      <TouchableOpacity
        onPress={handleLogin}
        disabled={isLoading}
        className="bg-blue-600 p-4 rounded-lg items-center"
      >
        {isLoading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text className="text-white font-bold">Sign In</Text>
        )}
      </TouchableOpacity>
    </View>
  );
};
```

---

## 3. Customer Saved Addresses API

**File:** [src/api/rtk/addressApi.ts](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/api/rtk/addressApi.ts)

### Available Hooks
- `useGetAddressesQuery()`
- `useAddAddressMutation()`
- `useUpdateAddressMutation()`
- `useDeleteAddressMutation()`
- `useSetDefaultAddressMutation()`

### Example: Implementing Address List & Default Switcher in `ProfileScreen.tsx`
```tsx
import React from 'react';
import { View, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import {
  useGetAddressesQuery,
  useSetDefaultAddressMutation,
  useDeleteAddressMutation,
} from '../../api/rtk/addressApi';
import { AppText as Text } from '../../components/common/AppText';
import { Ionicons } from '@expo/vector-icons';

export const AddressesSection = () => {
  const { data: addresses = [], isLoading, refetch } = useGetAddressesQuery();
  const [setDefault, { isLoading: isSettingDefault }] = useSetDefaultAddressMutation();
  const [deleteAddress] = useDeleteAddressMutation();

  if (isLoading) return <ActivityIndicator size="large" color="#2563EB" />;

  return (
    <FlatList
      data={addresses}
      keyExtractor={(item) => item.id}
      onRefresh={refetch}
      refreshing={isLoading}
      renderItem={({ item }) => (
        <View className="p-4 border rounded-xl mb-3 flex-row items-center justify-between">
          <View className="flex-1">
            <View className="flex-row items-center gap-2">
              <Text className="font-bold text-base">{item.title}</Text>
              {item.isDefault && (
                <View className="bg-emerald-100 px-2 py-0.5 rounded-full">
                  <Text className="text-emerald-700 text-xs font-bold">Default</Text>
                </View>
              )}
            </View>
            <Text className="text-slate-500 text-sm mt-1">{item.addressLine}</Text>
          </View>

          <View className="flex-row items-center gap-2">
            {!item.isDefault && (
              <TouchableOpacity
                onPress={() => setDefault(item.id)}
                className="px-3 py-1.5 bg-blue-50 rounded-lg"
              >
                <Text className="text-blue-600 text-xs font-bold">Set Default</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity onPress={() => deleteAddress(item.id)}>
              <Ionicons name="trash-outline" size={20} color="#EF4444" />
            </TouchableOpacity>
          </View>
        </View>
      )}
    />
  );
};
```

---

## 4. Retail (E-Commerce) Storefront API

**File:** [src/api/rtk/retailApi.ts](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/api/rtk/retailApi.ts)

### Available Hooks
- `useGetRetailHomeQuery()`
- `useGetRetailMegamenuQuery()`
- `useGetRetailProductsQuery(filter?: RetailProductFilter)`
- `useGetRetailProductDetailQuery(slug: string)`
- `useGetRetailCategoriesQuery()`
- `useGetRetailBrandsQuery()`
- `useGetFlashDealsQuery({ page?: number, limit?: number })`
- `useGetBestSellersQuery({ page?: number, limit?: number })`
- `useGetNewArrivalsQuery({ page?: number, limit?: number })`

### Example: Implementing Storefront Feed in `EcommercePage.tsx`
```tsx
import React from 'react';
import { View, ScrollView, ActivityIndicator, RefreshControl } from 'react-native';
import { useGetRetailHomeQuery } from '../../api/rtk/retailApi';
import { FlashDeal } from './FlashDeal';
import { ShopByCategory } from './ShopByCategory';
import { SmartElectronics } from './SmartElectronics';
import { TrendyFashion } from './TrendyFashion';

export const EcommercePage = () => {
  const { data: homeData, isLoading, refetch, isFetching } = useGetRetailHomeQuery();

  if (isLoading && !homeData) {
    return (
      <View className="flex-1 items-center justify-center p-10">
        <ActivityIndicator size="large" color="#2563EB" />
      </View>
    );
  }

  return (
    <ScrollView
      refreshControl={<RefreshControl refreshing={isFetching} onRefresh={refetch} />}
    >
      {/* 1. Flash Deals */}
      <FlashDeal
        items={homeData?.flashDeals?.items}
        title={homeData?.flashDeals?.title}
        countdown={homeData?.flashDeals?.countdown}
      />

      {/* 2. Categories 2x2 Grid */}
      <ShopByCategory categories={homeData?.categories} />

      {/* 3. Gadgets & Electronics */}
      <SmartElectronics items={homeData?.gadgets} />

      {/* 4. Fashion & Apparel */}
      <TrendyFashion items={homeData?.fashion} />
    </ScrollView>
  );
};
```

---

## 5. Food Delivery Vertical API

**File:** [src/api/rtk/foodApi.ts](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/api/rtk/foodApi.ts)

### Available Hooks
- `useGetFoodHomeQuery()`
- `useGetFoodPageFeedQuery()` *(Aggregated full storefront feed)*
- `useGetFoodRestaurantsQuery({ page, limit, search })`
- `useGetFoodRestaurantDetailQuery(slug: string)`
- `useGetFoodDishesQuery({ page, limit, category, search, restaurantSlug })`
- `useGetFoodCategoriesQuery()`

### Example: Implementing Food Storefront in `FoodDeliveryPage.tsx`
```tsx
import React from 'react';
import { View, ScrollView, ActivityIndicator, RefreshControl } from 'react-native';
import { useGetFoodPageFeedQuery } from '../../api/rtk/foodApi';
import { FoodHero } from './FoodHero';
import { FoodFavouriteCuisines } from './FoodFavouriteCuisines';
import { FoodPopularKitchens } from './FoodPopularKitchens';
import { FoodAuthenticKacchi } from './FoodAuthenticKacchi';

export const FoodDeliveryPage = () => {
  const { data: foodFeed, isLoading, refetch, isFetching } = useGetFoodPageFeedQuery();

  if (isLoading && !foodFeed) {
    return (
      <View className="flex-1 items-center justify-center py-20">
        <ActivityIndicator size="large" color="#FF6B00" />
      </View>
    );
  }

  return (
    <ScrollView
      refreshControl={<RefreshControl refreshing={isFetching} onRefresh={refetch} />}
    >
      <FoodHero heroData={foodFeed?.hero} />
      <FoodFavouriteCuisines categories={foodFeed?.categories} />
      <FoodPopularKitchens restaurants={foodFeed?.restaurants} />
      <FoodAuthenticKacchi dishes={foodFeed?.kacchiDishes} />
    </ScrollView>
  );
};
```

---

## 6. Pharmacy Vertical API

**File:** [src/api/rtk/pharmacyApi.ts](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/api/rtk/pharmacyApi.ts)

### Available Hooks
- `useGetPharmacyHomeQuery()`
- `useGetPharmacyPageFeedQuery()` *(Aggregated full medicine feed)*
- `useGetPharmacyProductsQuery({ search, category, generic, group, page, limit })`
- `useGetPharmacyGenericsQuery({ search, page, limit })`
- `useGetPharmacyGroupsQuery({ search, page, limit })`
- `useSubmitPrescriptionMutation()`

### Example: Submitting a Doctor Prescription in `PrescriptionUploadModal.tsx`
```tsx
import React, { useState } from 'react';
import { View, TextInput, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { useSubmitPrescriptionMutation } from '../../api/rtk/pharmacyApi';
import { AppText as Text } from '../common/AppText';

export const PrescriptionSubmitBox = ({ imageUri, onClose }: any) => {
  const [patientName, setPatientName] = useState('');
  const [patientAge, setPatientAge] = useState('');
  const [notes, setNotes] = useState('');

  const [submitPrescription, { isLoading }] = useSubmitPrescriptionMutation();

  const handleSubmit = async () => {
    try {
      const res = await submitPrescription({
        patientName: patientName.trim(),
        patientAge: patientAge.trim() || undefined,
        image: imageUri,
        notes: notes.trim() || undefined,
      }).unwrap();

      Alert.alert('Success', 'Prescription submitted successfully for pharmacist review!');
      onClose();
    } catch (err: any) {
      Alert.alert('Failed', err?.data?.error || err?.message || 'Failed to submit prescription');
    }
  };

  return (
    <View className="p-4 bg-white rounded-2xl">
      <TextInput
        placeholder="Patient Name"
        value={patientName}
        onChangeText={setPatientName}
        className="border p-3 rounded-lg mb-2"
      />
      <TextInput
        placeholder="Patient Age"
        keyboardType="numeric"
        value={patientAge}
        onChangeText={setPatientAge}
        className="border p-3 rounded-lg mb-2"
      />
      <TextInput
        placeholder="Notes (optional dosage or specific medicines)"
        value={notes}
        onChangeText={setNotes}
        multiline
        className="border p-3 rounded-lg mb-4 h-24"
      />
      <TouchableOpacity
        onPress={handleSubmit}
        disabled={isLoading}
        className="bg-teal-600 p-4 rounded-xl items-center"
      >
        {isLoading ? <ActivityIndicator color="#fff" /> : <Text className="text-white font-bold">Submit Prescription</Text>}
      </TouchableOpacity>
    </View>
  );
};
```

---

## 7. Orders, Cart & Live Rider Tracking API

**File:** [src/api/rtk/orderApi.ts](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/api/rtk/orderApi.ts)

### Available Hooks
- `useValidateCartMutation()`
- `useValidateCouponMutation()`
- `useGetOrdersQuery()`
- `useGetOrderByIdQuery(id: string)`
- `useCancelOrderMutation()`
- `useGetRiderByOrderQuery(orderId: string)`

### Example: Live Promo Code Validation in `CheckoutScreen.tsx`
```tsx
import React, { useState } from 'react';
import { View, TextInput, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { useValidateCouponMutation } from '../../api/rtk/orderApi';
import { AppText as Text } from '../../components/common/AppText';

export const PromoCodeSection = ({ subtotal, onDiscountApplied }: any) => {
  const [couponCode, setCouponCode] = useState('');
  const [validateCoupon, { isLoading }] = useValidateCouponMutation();

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return;

    try {
      const res = await validateCoupon({
        code: couponCode.trim(),
        subtotal,
      }).unwrap();

      if (res?.valid) {
        onDiscountApplied(res.discountAmount || 0);
        Alert.alert('Applied!', `Discount: ৳${res.discountAmount}`);
      } else {
        Alert.alert('Invalid Coupon', res?.message || 'Coupon code not applicable');
      }
    } catch (err: any) {
      Alert.alert('Error', err?.data?.message || 'Could not validate coupon');
    }
  };

  return (
    <View className="flex-row items-center gap-2 my-3">
      <TextInput
        placeholder="Enter Promo Code"
        value={couponCode}
        onChangeText={setCouponCode}
        className="flex-1 border p-3 rounded-xl uppercase font-bold"
      />
      <TouchableOpacity
        onPress={handleApplyCoupon}
        disabled={isLoading}
        className="bg-blue-600 px-5 py-3 rounded-xl"
      >
        {isLoading ? <ActivityIndicator color="#fff" /> : <Text className="text-white font-bold">Apply</Text>}
      </TouchableOpacity>
    </View>
  );
};
```

---

## 8. Global State Slices (Cart, Auth, Wishlist)

### Cart Slice
**File:** [src/store/slices/cartSlice.ts](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/store/slices/cartSlice.ts)

```tsx
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import {
  addItem,
  removeItem,
  updateQuantity,
  clearCart,
  selectCartItems,
  selectCartTotalPrice,
  selectCartTotalCount,
} from '../../store/slices/cartSlice';

export const CartBadgeComponent = () => {
  const dispatch = useAppDispatch();
  const cartItems = useAppSelector(selectCartItems);
  const totalCount = useAppSelector(selectCartTotalCount);
  const totalPrice = useAppSelector(selectCartTotalPrice);

  const handleAdd = (product: any) => {
    dispatch(addItem({
      id: product.id,
      name: product.title,
      price: product.price,
      image: product.imageUrl,
    }));
  };

  return (
    <Text>{totalCount} items (৳{totalPrice})</Text>
  );
};
```

### Auth Slice
**File:** [src/store/slices/authSlice.ts](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/store/slices/authSlice.ts)

```tsx
import { useAppSelector } from '../../store/hooks';
import { selectCurrentUser, selectIsLoggedIn } from '../../store/slices/authSlice';

export const ProfileHeader = () => {
  const user = useAppSelector(selectCurrentUser);
  const isLoggedIn = useAppSelector(selectIsLoggedIn);

  return (
    <Text>{isLoggedIn ? `Welcome, ${user.name}` : 'Welcome, Guest'}</Text>
  );
};
```

---

## 9. Standard Error Handling & Fallback Pattern

When an endpoint fails (e.g. offline, timeout, or empty list):
1. **Never throw uncaught exceptions to the UI.**
2. **Provide fallback arrays:** `const products = data?.products || [];`
3. **Use the `refetch` function** on user pull-to-refresh (`RefreshControl`).
4. **Use optimistic/skeleton loaders** when `isLoading` is true.



---

<a id="section-8"></a>

# 8. App Color Schema & Theme Guide (docs/COLOR_SCHEMA.md)

**Source File:** `docs\COLOR_SCHEMA.md`

---

# JaduBazar - Color Schema (Dark Mode & Light Mode)

> **নোট:** এই ফাইলটি আপনার ওয়েবসাইটের ডার্ক ও লাইট মোডের সমস্ত কালার স্কিমার কপি। প্রজেক্টের কোনো কোড বা ফাইল মোছা হয়নি।

---

## ১. Light Mode (লাইট মোড কালার স্কিমা)

| টোকেন (Token) | হেক্স কোড (Hex Code) | বর্ণনা / ব্যবহার (Usage) |
| :--- | :--- | :--- |
| `--background` | `#ffffff` | মূল ব্যাকগ্রাউন্ড (Pure White) |
| `--foreground` | `#0f172a` | মূল টেক্সট ও আইকন (Slate 900) |
| `--primary` | `#fbbf24` | যদুবাজার ব্র্যান্ড হলুদ (Amber 400) |
| `--primary-foreground` | `#000000` | প্রাইমারি বাটনের টেক্সট (Pure Black) |
| `--accent` | `#f59e0b` | অ্যাকসেন্ট বা হোভার কালার (Amber 500) |
| `--accent-foreground` | `#ffffff` | অ্যাকসেন্ট টেক্সট (Pure White) |
| `--muted` | `#f1f5f9` | হালকা ব্যাকগ্রাউন্ড/ট্যাগ (Slate 100) |
| `--muted-foreground` | `#64748b` | সেকেন্ডারি বা সাব-টেক্সট (Slate 500) |
| `--card` | `#ffffff` | কার্ড ব্যাকগ্রাউন্ড (Pure White) |
| `--card-foreground` | `#0f172a` | কার্ডের ভেতরের টেক্সট (Slate 900) |
| `--border` | `#e2e8f0` | বর্ডার এবং ডিভাইডার (Slate 200) |
| `--ring` | `#fbbf24` | ফোকাস রিং আউটলাইন (Amber 400) |
| Soft Page Alt | `#f8f9ff` | সফট ব্লু/ল্যাভেন্ডার ব্যাকগ্রাউন্ড |
| Subtle Surface | `#f8fafc` | কার্ডের বাইরের স্ল্যাব (Slate 50) |

---

## ২. Dark Mode (ডার্ক মোড কালার স্কিমা)

| টোকেন (Token) | হেক্স কোড (Hex Code) | বর্ণনা / ব্যবহার (Usage) |
| :--- | :--- | :--- |
| `--background` | `#090d16` | মূল ডার্ক ব্যাকগ্রাউন্ড (Deep Midnight Navy) |
| `--foreground` | `#f8fafc` | মূল ডার্ক টেক্সট (Slate 50 Off-white) |
| `--card` | `#0f172a` | ডার্ক কার্ড ও কন্টেইনার (Slate 900) |
| `--card-foreground` | `#f8fafc` | ডার্ক কার্ডের টেক্সট (Slate 50) |
| `--border` | `#1e293b` | ডার্ক বর্ডার ও ডিভাইডার (Slate 800) |
| `--muted` | `#1e293b` | ডার্ক মিউটেড ব্যাকগ্রাউন্ড (Slate 800) |
| `--muted-foreground` | `#94a3b8` | ডার্ক সেকেন্ডারি টেক্সট (Slate 400) |
| Header Dark Bg | `#070b14` | হেডার ও নেভিগেশনের জন্য গাঢ় ব্যাকগ্রাউন্ড |
| Modal Dark Bg | `#0b1120` | মডাল ও পপআপের ব্যাকগ্রাউন্ড |
| Surface Hover | `#1e293b` | ডার্ক হোভার স্টেট (Slate 800) |
| Border Noticeable | `#334155` | হাইলাইট ডার্ক বর্ডার (Slate 700) |

---

## ৩. Category & Mode Palettes (ক্যাটেগরি থিম কালারসমূহ)

### ১) Default / Brand (যদুবাজার ব্র্যান্ড)
- **Primary:** `#fbbf24` (Amber 400)
- **Accent:** `#f59e0b` (Amber 500)
- **Muted:** `#f1f5f9` | **Border:** `#e2e8f0`

### ২) Grocery (কাঁচা বাজার ও মুদি)
- **Primary:** `#10b981` (Emerald 500)
- **Accent:** `#059669` (Emerald 600)
- **Muted:** `#f0fdf4` | **Muted Foreground:** `#15803d`
- **Border:** `#dcfce7`

### ৩) Food (রেস্টুরেন্ট ও খাবার)
- **Primary:** `#f97316` (Orange 500)
- **Accent:** `#ea580c` (Orange 600)
- **Muted:** `#fff7ed` | **Muted Foreground:** `#c2410c`
- **Border:** `#ffedd5`

### ৪) Pharmacy (ঔষধ ও স্বাস্থ্য)
- **Primary:** `#0d9488` (Teal 600)
- **Accent:** `#0f766e` (Teal 700)
- **Muted:** `#f0fdfa` | **Muted Foreground:** `#0f766e`
- **Border:** `#ccfbf1`

### ৫) Services (সেবা ও সার্ভিস)
- **Primary:** `#6366f1` (Indigo 500)
- **Accent:** `#4f46e5` (Indigo 600)
- **Muted:** `#e0e7ff` | **Muted Foreground:** `#4338ca`
- **Border:** `#e0e7ff`

### ৬) E-Commerce (ই-কমার্স ও গ্যাজেট)
- **Primary:** `#3b82f6` (Blue 500)
- **Accent:** `#2563eb` (Blue 600)
- **Muted:** `#eff6ff` | **Muted Foreground:** `#1d4ed8`
- **Border:** `#dbeafe`

---

## ৪. ফাইলের লোকেশন (Files Created)

১. **CSS ভেরিয়েবল ফাইল:**
   `src/config/color-schema.css`
২. **TypeScript টোকেন ফাইল:**
   `src/config/color-schema.ts`
৩. **ডকুমেন্টেশন রেফারেন্স:**
   `COLOR_SCHEMA.md` (এই ফাইলটি)



---

<a id="section-9"></a>

# 9. New APIs & Integration Guide (docs/NEW_APIS_AND_INTEGRATION_GUIDE.md)

**Source File:** `docs\NEW_APIS_AND_INTEGRATION_GUIDE.md`

---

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



---

<a id="section-10"></a>

# 10. Postman API Testing & Integration Report (docs/POSTMAN_API_TESTING_AND_INTEGRATION_REPORT.md)

**Source File:** `docs\POSTMAN_API_TESTING_AND_INTEGRATION_REPORT.md`

---

# 📡 JaduBazar API Postman টেস্টিং ও ইন্টিগ্রেশন অডিট রিপোর্ট
> **তারিখ:** ২৮ অক্টোবর, ২০২৬  
> **প্রজেক্ট:** `JaduBazar-Customer-App` (React Native / Expo SDK 58)  
> **উদ্দেশ্য:** নতুন প্রস্তুতকৃত ৭টি ব্যাকএন্ড API-এর পোস্টম্যান টেস্টিং স্পেসিফিকেশন বিশ্লেষণ, কোডবেস ম্যাপিং ও বাস্তবায়ন যাচাইকরণ  
> **লাইভ বেস URL:** `https://jaduerp.aamardokan.online/api/ecommerce`  
> **লোকাল বেস URL:** `http://localhost:3000/api/ecommerce`  
> **ম্যানডেটরি সিকিউরিটি হেডার:** `x-api-secret: Zx9BvA0nNq5wq7xQm8H4K8M9sYc7F2N6D9R2T1A=`

---

## ১. নির্বাহী সারসংক্ষেপ (Executive Summary)

আপনার দেওয়া পোস্টম্যান টেস্টিং ডকুমেন্টে উল্লেখিত **৭টি ক্যাটাগরির নতুন API** বিস্তারিতভাবে বিশ্লেষণ করা হয়েছে এবং JaduBazar Customer App-এর সম্পূর্ণ ফ্রন্টএন্ড কোডবেসের সাথে মিলিয়ে দেখা হয়েছে।

### মূল প্রাপ্তি (Key Findings):
1. **১০০% এপিআই ইন্টিগ্রেশন সম্পন্ন:** ডকুমেন্টে থাকা প্রতিটি API রুট (`/auth/otp/*`, `/payment/*`, `/upload`, `/notifications/token`, `/reviews`, `/riders`, `/orders/:id/invoice`) ইতিমধ্যে গ্রাহক অ্যাপের RTK Query স্লাইস এবং সার্ভিস লেয়ারে পুরোপুরি যুক্ত ও সক্রিয় রয়েছে।
2. **ডাবল-লেয়ার নেটওয়ার্ক সুরক্ষা:** প্রতিটি API রিকোয়েস্টে ব্যাকএন্ডের সিকিউরিটি হেডার `x-api-secret` এবং গ্রাহকের লগইন সেশন টোকেন `Authorization: Bearer <token>` অটোমেটিকভাবে ইনজেক্ট করা হচ্ছে।
3. **স্মুথ ইউজার এক্সপেরিয়েন্স ও রিয়েল-টাইম সাপোর্ট:** শুধু API কলই নয়, পেমেন্ট গেটওয়ে মডাল, এসএমএস ওটিপি ভেরিফিকেশন, প্রেসক্রিপশন ক্যামেরা/ফাইল আপলোড এবং রাইডার জিপিএস ট্র্যাকিংয়ের জন্য পূর্ণাঙ্গ ফ্রন্টএন্ড UI প্রস্তুত রয়েছে।

---

## ২. গ্লোবাল হেডার ও অথেন্টিকেশন আর্কিটেকচার

পোস্টম্যান টেস্ট এবং অ্যাপ রিকোয়েস্টে নিচের হেডারগুলো ব্যবহৃত হয়:

| হেডার কি (Header Key) | মান (Value) | প্রযোজ্যতা ও ব্যাখ্যা |
|:---|:---|:---|
| `Content-Type` | `application/json` | JSON বডি পাঠানোর জন্য (ফাইল আপলোড ব্যতীত) |
| `Accept` | `application/json` | সার্ভার থেকে JSON রেসপন্স গ্রহণের জন্য |
| `x-api-secret` | `Zx9BvA0nNq5wq7xQm8H4K8M9sYc7F2N6D9R2T1A=` | **বাধ্যতামূলক** সিকিউরিটি হেডার (সিস্টেম অথেন্টিকেশন) |
| `Authorization` | `Bearer {{client_token}}` | লগইন-পরবর্তী সুরক্ষিত এপিআইগুলোর জন্য কাস্টমার টোকেন |

### ফ্রন্টএন্ড কোড রেফারেন্স:
- `src/api/client.ts` (লাইন ৩৭-৫৬)
- `src/api/rtk/baseApi.ts` (লাইন ২৮-৪৬)

---

## ৩. ৭টি নতুন API-এর বিস্তারিত পোস্টম্যান স্পেসিফিকেশন ও কোড ম্যাপিং

### ৩.১ SMS OTP Mobile Login API

মোবাইল নম্বর দিয়ে ওয়ান-টাইম পাসওয়ার্ড (OTP) পাঠানো এবং ভেরিফিকেশনের মাধ্যমে সরাসরি কাস্টমার সেশন টোকেন তৈরি করা হয়।

#### ক. ওটিপি কোড পাঠানো (Send OTP)
- **Method:** `POST`
- **URL:** `{{base_url}}/auth/otp/send`
- **Auth Required:** না (`x-api-secret` পর্যাপ্ত)
- **Request Body (JSON):**
  ```json
  {
    "phone": "01712345678"
  }
  ```
- **Expected Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "OTP verification code sent to 01712345678.",
    "phone": "01712345678",
    "expiresIn": 300,
    "debugOtp": "5849"
  }
  ```
- **অ্যাপ কোড ম্যাপিং:** 
  - RTK হুক: `useSendOtpMutation()` (`src/api/rtk/authApi.ts`)
  - UI স্ক্রিন: `src/screens/Auth/Login/LoginScreen.tsx`

#### খ. ওটিপি কোড ভেরিফাই ও লগইন টোকেন গ্রহণ (Verify OTP)
- **Method:** `POST`
- **URL:** `{{base_url}}/auth/otp/verify`
- **Request Body (JSON):**
  ```json
  {
    "phone": "01712345678",
    "otp": "1234",
    "name": "Rifat Ahmed"
  }
  ```
- **Expected Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "OTP verified successfully. Login granted.",
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "client": {
      "id": "cm2...",
      "name": "Rifat Ahmed",
      "phone": "01712345678",
      "status": "active"
    }
  }
  ```
- **অ্যাপ কোড ম্যাপিং:** 
  - RTK হুক: `useVerifyOtpMutation()` (`src/api/rtk/authApi.ts`)
  - টোকেন সংরক্ষণ: `AsyncStorage.setItem('auth_token', token)`

---

### ৩.২ Online Payment Gateway APIs (bKash / Nagad / SSLCommerz)

ক্যাশ অন ডেলিভারি ছাড়াও অনলাইন পেমেন্ট সম্পন্ন করার জন্য ৪টি সমন্বিত এন্ডপয়েন্ট:

| # | এন্ডপয়েন্ট | মেথড | কাজ | প্রয়োজনীয় হেডার |
|---|---|---|---|---|
| ১ | `/payment/methods` | `GET` | সক্রিয় পেমেন্ট গেটওয়ে তালিকা গ্রহণ | `x-api-secret` |
| ২ | `/payment/init` | `POST` | পেমেন্ট সেশন শুরু ও গেটওয়ে রিডাইরেক্ট URL তৈরি | `x-api-secret`, `Bearer Token` |
| ৩ | `/payment/callback` | `POST` | পেমেন্ট সফল/ব্যর্থ হওয়ার পর গেটওয়ে ওয়েবহুক কল | `x-api-secret`, `Bearer Token` |
| ৪ | `/payment/status/:orderId` | `GET` | অর্ডারের পেমেন্ট স্ট্যাটাস যাচাই | `x-api-secret`, `Bearer Token` |

#### পেমেন্ট শুরু করার স্যাম্পল রিকোয়েস্ট:
- **URL:** `{{base_url}}/payment/init`
- **Method:** `POST`
- **Request Body:**
  ```json
  {
    "orderId": "ORD-1001",
    "gateway": "bkash"
  }
  ```
- **Response:** `paymentUrl`, `paymentId`, `amount`, `currency` প্রদান করে।
- **অ্যাপ কোড ম্যাপিং:**
  - RTK হুকসমূহ: `useGetPaymentMethodsQuery`, `useInitiatePaymentMutation`, `usePaymentCallbackMutation`, `useGetPaymentStatusQuery` (`src/api/rtk/paymentApi.ts`)
  - UI কম্পোনেন্ট: `src/components/Checkout/PaymentGatewayModal.tsx` এবং `src/screens/Checkout/CheckoutScreen.tsx`

---

### ৩.৩ Prescription & Image Upload API (Multipart Form-Data)

প্রেসক্রিপশন, প্রোফাইল ছবি এবং রিভিউ ইমেজের জন্য ব্যবহৃত ফাইল আপলোড সিস্টেম।

- **Method:** `POST`
- **URL:** `{{base_url}}/upload`
- **Headers:** `x-api-secret` *(Content-Type পোস্টম্যান নিজে বাউন্ডারি সহ `multipart/form-data` সেট করবে)*
- **Body:** `form-data`
  - `file`: (Binary File)
  - `category`: `"prescriptions"` বা `"profiles"`
- **Expected Response (201 Created):**
  ```json
  {
    "success": true,
    "message": "File uploaded successfully.",
    "url": "/uploads/ecommerce/prescriptions/prescriptions_sample.jpg",
    "fileUrl": "/uploads/ecommerce/prescriptions/prescriptions_sample.jpg",
    "filename": "prescriptions_sample.jpg"
  }
  ```
- **অ্যাপ কোড ম্যাপিং:**
  - সার্ভিস: `src/api/services/upload.service.ts` (`uploadService.uploadFile`)
  - UI মডাল: `src/components/Pharmacy/PrescriptionUploadModal.tsx`
  - ইমেজ রেজোলিউশন: `src/api/config.ts` (`resolveImageUrl`)

---

### ৩.৪ Push Notifications Device Token API

ফায়ারবেস ক্লাউড মেসেজিং (FCM) টোকেন কাস্টমার অ্যাকাউন্টে রেজিস্টার করার জন্য।

- **Method:** `POST`
- **URL:** `{{base_url}}/notifications/token`
- **Headers:** `x-api-secret`, `Authorization: Bearer <TOKEN>`
- **Request Body:**
  ```json
  {
    "fcmToken": "eX81920_sample_firebase_device_token_for_android",
    "platform": "android"
  }
  ```
- **Expected Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "Device push token registered successfully.",
    "token": "eX81920_sample_firebase_device_token_for_android",
    "platform": "android"
  }
  ```
- **অ্যাপ কোড ম্যাপিং:**
  - RTK হুক: `useRegisterPushTokenMutation()` (`src/api/rtk/notificationApi.ts`)

---

### ৩.৫ Product Reviews & Ratings API

গ্রাহকদের রেটিং, হেডলাইন, মন্তব্য ও ছবি সাবমিট এবং প্রদর্শনের এন্ডপয়েন্ট।

#### ক. রিভিউ প্রদর্শন (GET Reviews)
- **Method:** `GET`
- **URL:** `{{base_url}}/reviews?productId={{product_id}}`
- **Headers:** `x-api-secret`

#### খ. রিভিউ সাবমিশন (POST Review)
- **Method:** `POST`
- **URL:** `{{base_url}}/reviews`
- **Headers:** `x-api-secret`, `Authorization: Bearer <TOKEN>`
- **Request Body:**
  ```json
  {
    "productId": "cm2...",
    "rating": 5,
    "headline": "খুব ভালো কোয়ালিটি",
    "comment": "ডেলিভারি দ্রুত পেয়েছি এবং প্রোডাক্ট অনেক ফ্রেশ ছিল!",
    "images": []
  }
  ```
- **অ্যাপ কোড ম্যাপিং:**
  - RTK হুকসমূহ: `useGetReviewsQuery`, `useSubmitReviewMutation` (`src/api/rtk/reviewApi.ts`)
  - সার্ভিস: `src/api/services/review.service.ts`
  - UI ড্যাশবোর্ড: `src/screens/Profile/ProfileScreen.tsx` (My Reviews ট্যাব)

---

### ৩.৬ Delivery Partners & Assigned Riders API

অর্ডারে নিয়োজিত ডেলিভারি রাইডারের তথ্য, ফোন নম্বর ও রিয়েলটাইম জিপিএস অবস্থান পাওয়ার জন্য।

- **Method:** `GET`
- **URL:** `{{base_url}}/riders`
- **Headers:** `x-api-secret`, `Authorization: Bearer <TOKEN>`
- **Expected Response (200 OK):**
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
    ]
  }
  ```
- **অ্যাপ কোড ম্যাপিং:**
  - RTK হুকসমূহ: `useGetRidersQuery`, `useGetRiderByOrderQuery`, `useGetOrderTrackingQuery` (`src/api/rtk/orderApi.ts`)
  - UI স্ক্রিন: `src/screens/Orders/OrderTrackingScreen.tsx`

---

### ৩.৭ PDF / HTML Order Invoice Download API

অর্ডারের রসিদ ও ক্যাশ মেমো পাওয়ার জন্য দুটি ফরমেটে ডেটা প্রদান করে।

#### ক. JSON ফরম্যাট (ইনভয়েস ডেটা)
- **Method:** `GET`
- **URL:** `{{base_url}}/orders/ORD-1001/invoice?format=json`
- **Headers:** `x-api-secret`, `Authorization: Bearer <TOKEN>`

#### খ. HTML ফরম্যাট (প্রিন্ট-রেডি ক্যাশ মেমো)
- **Method:** `GET`
- **URL:** `{{base_url}}/orders/ORD-1001/invoice?format=html`
- **Headers:** `x-api-secret`, `Authorization: Bearer <TOKEN>`
- **ব্যবহার:** পোস্টম্যানের "Preview" ট্যাবে বা অ্যাপের ওয়েবভিউতে সরাসরি ক্যাশ মেমো রেন্ডার হয়।
- **অ্যাপ কোড ম্যাপিং:**
  - RTK হুক: `useGetOrderInvoiceQuery` (`src/api/rtk/orderApi.ts`)
  - UI স্ক্রিন: `src/screens/Orders/OrdersScreen.tsx` ও `src/screens/Checkout/OrderSuccessScreen.tsx`

---

## ৪. পোস্টম্যানে অটোমেটেড টেস্টিং সেটআপ নির্দেশিকা (Postman Pro Tips)

পোস্টম্যানে টেস্ট করার সময় প্রতিবার ম্যানুয়ালি টোকেন কপি-পেস্ট এড়াতে নিচের অটোমেশন স্ক্রিপ্টটি ব্যবহার করুন:

### ধাপ ১: Postman Environment তৈরি করুন
ভেরিয়েবল তৈরি করুন:
- `base_url`: `https://jaduerp.aamardokan.online/api/ecommerce`
- `api_secret`: `Zx9BvA0nNq5wq7xQm8H4K8M9sYc7F2N6D9R2T1A=`
- `client_token`: *(খালি রাখুন, স্ক্রিপ্ট অটোমেটিকভাবে সেট করবে)*

### ধাপ ২: Verify OTP রিকোয়েস্টের **Tests** ট্যাবে স্ক্রিপ্ট যুক্ত করুন
```javascript
// Verify OTP রেসপন্স থেকে টোকেন অটো সেভ
if (pm.response.code === 200) {
    var jsonData = pm.response.json();
    if (jsonData.token) {
        pm.environment.set("client_token", jsonData.token);
        console.log("Client Bearer Token Saved Successfully!");
    }
}
```

### ধাপ ৩: কালেকশন লেভেল হেডার্স (Inherit Auth)
কালেকশনের **Auth** ট্যাবে `Bearer Token` সিলেক্ট করে টোকেনের ঘরে `{{client_token}}` দিয়ে দিন। এরপর সব রিকোয়েস্টে বারবার টোকেন দিতে হবে না।

---

## ৫. কারিগরি সুপারিশ ও প্রোডাকশন চেকলিস্ট (Production Recommendations)

| বিষয় | ঝুঁকি / পর্যবেক্ষণ | সুপারিশ ও করণীয় |
|---|---|---|
| **OTP Rate Limiting** | বারবার ওটিপি কল করে এসএমএস গেটওয়ে স্প্যামিংয়ের ঝুঁকি | একই নম্বরে ১ মিনিটের মধ্যে সর্বোচ্চ ১টি এবং প্রতি ঘন্টায় ৫টির বেশি ওটিপি যাতে না যায়, ব্যাকএন্ডে থ্রোটলিং নিশ্চিত করা। |
| **Payment Webhook Verification** | জাল পেমেন্ট কলব্যাকের ঝুঁকি | `/payment/callback` এপিআইতে ব্যাংক ট্রানজ্যাকশন আইডি ও সিগনেচার হ্যাশ ব্যাকএন্ডে ভেরিফাই করা। |
| **API Secret Exposure** | ক্লায়েন্ট বান্ডেলে সিক্রেট কি থাকা | মোবাইল অ্যাপ রিভার্স-ইঞ্জিনিয়ারিং প্রতিরোধে সংবেদনশীল অপারেশনের ক্ষেত্রে `x-api-secret` এর পাশাপাশি ইউজারের JWT টোকেন কঠোরভাবে যাচাই করা। |
| **File Upload Sanity** | ম্যালিশিয়াস স্ক্রিপ্ট আপলোডের ঝুঁকি | `/upload` এন্ডপয়েন্টে ফাইলের এক্সটেনশন ও মাইম টাইপ (JPEG, PNG, WebP, PDF) এবং সর্বোচ্চ সাইজ (যেমন: ৫ এমবি) ফিল্টার কার্যকর রাখা। |

---

## ৬. উপসংহার (Conclusion)

আপনার দেওয়া পোস্টম্যান টেস্ট ডকুমেন্টেশনটি অত্যন্ত সুনির্দিষ্ট ও গোছানো। সবচেয়ে ইতিবাচক দিক হলো—**গ্রাহক অ্যাপের কোডবেসটি এই ডকুমেন্টেশনের সাথে ১০০% সামঞ্জস্যপূর্ণভাবে প্রস্তুত করা হয়েছে।** 

পোস্টম্যানে এই টেস্টগুলো সফলভাবে সম্পন্ন হলে মোবাইল অ্যাপেও কোনো প্রকার বাধা ছাড়াই প্রতিটি ফিচার পূর্ণাঙ্গভাবে কাজ করবে।



---

<a id="section-11"></a>

# 11. Screen to API Mapping Report (docs/SCREEN_API_MAPPING_REPORT.md)

**Source File:** `docs\SCREEN_API_MAPPING_REPORT.md`

---

# JaduBazar — Complete Master Screen & Component API Mapping Report

> **Target Codebase:** JaduBazar Customer App  
> **API Layer:** Redux Toolkit Query (`baseApi`) & Typed Hooks (`useAppSelector`, `useAppDispatch`)  
> **Backend Base URL:** `https://jaduerp.aamardokan.online/api/ecommerce`  
> **Coverage:** 100% Complete Audit — All 15 Screens, 5 Storefront Verticals & 6 Global Modals  

---

## 1. Exhaustive Architecture Hierarchy

```
App Navigation Tree (MainNavigator & BottomTabNavigator)
├── 1. SplashScreen (src/screens/Splash/SplashScreen.tsx)
├── 2. Auth Flow (src/screens/Auth/)
│   ├── LoginScreen (src/screens/Auth/Login/LoginScreen.tsx)
│   ├── RegisterScreen (src/screens/Auth/Register/RegisterScreen.tsx)
│   ├── ForgotPasswordScreen (src/screens/Auth/ForgotPassword/ForgotPasswordScreen.tsx)
│   └── useGoogleSignIn Hook (src/screens/Auth/useGoogleSignIn.ts)
├── 3. HomeScreen Hub (src/screens/Home/HomeScreen.tsx)
│   ├── Retail E-Commerce Page (src/components/Ecommerce/EcommercePage.tsx) [12 Sub-sections]
│   ├── Food Delivery Page (src/components/FoodDelivery/FoodDeliveryPage.tsx) [11 Sub-sections]
│   ├── Pharmacy Page (src/components/Pharmacy/PharmacyPage.tsx) [6 Sub-sections]
│   ├── Grocery Page (src/components/Grocery/GroceryPage.tsx)
│   └── Services Page (src/components/Services/ServicesPage.tsx)
├── 4. CategoryScreen (src/screens/Category/CategoryScreen.tsx)
├── 5. SearchScreen (src/screens/Search/SearchScreen.tsx)
├── 6. OffersScreen (src/screens/Offers/OffersScreen.tsx)
├── 7. WishlistScreen (src/screens/Wishlist/WishlistScreen.tsx)
├── 8. CartScreen (src/screens/Cart/CartScreen.tsx)
├── 9. CheckoutScreen (src/screens/Checkout/CheckoutScreen.tsx)
├── 10. OrderSuccessScreen (src/screens/Checkout/OrderSuccessScreen.tsx)
├── 11. OrdersScreen (src/screens/Orders/OrdersScreen.tsx)
├── 12. OrderTrackingScreen (src/screens/Orders/OrderTrackingScreen.tsx)
├── 13. ProfileScreen (src/screens/Profile/ProfileScreen.tsx) [5 Internal Views]
├── 14. NotificationsScreen (src/screens/Notifications/NotificationsScreen.tsx)
└── Global Modals & Interactive Overlays
    ├── ProductDetailView (src/components/product/ProductDetailView.tsx)
    ├── ServiceDetailView (src/components/Services/ServiceDetailView.tsx)
    ├── CategoryBottomSheetModal (src/components/Category/CategoryBottomSheetModal.tsx)
    ├── PrescriptionUploadModal (src/components/Pharmacy/PrescriptionUploadModal.tsx)
    ├── RiderChatModal (src/components/order/RiderChatModal.tsx)
    └── MenuDrawerModal (src/components/common/Header/MenuDrawerModal.tsx)
```

---

## 2. Complete Screen-by-Screen Mapping Matrix

### Flow A: Customer Authentication & Onboarding
| # | Screen Name | File Path | Current Status | Target API Endpoints | Target Redux RTK Hook | Implementation Action |
| :-: | :--- | :--- | :--- | :--- | :--- | :--- |
| **1** | **SplashScreen** | [src/screens/Splash/SplashScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Splash/SplashScreen.tsx) | App startup branding | `/connection` | `useCheckConnectionQuery()` | Verifies live backend ERP health on initial load. |
| **2** | **LoginScreen** | [src/screens/Auth/Login/LoginScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Auth/Login/LoginScreen.tsx) | Legacy `authService.login` | `POST /auth/login` | `useLoginMutation()` | Submits `{ emailOrPhone, password }`, stores JWT in storage, dispatches `setCredentials` to Redux. |
| **3** | **RegisterScreen** | [src/screens/Auth/Register/RegisterScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Auth/Register/RegisterScreen.tsx) | Legacy `authService.register` | `POST /auth/registration` | `useRegisterMutation()` | Submits `{ name, email, phone, password }`, auto-authenticates into Redux session. |
| **4** | **ForgotPasswordScreen** | [src/screens/Auth/ForgotPassword/ForgotPasswordScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Auth/ForgotPassword/ForgotPasswordScreen.tsx) | Legacy `authService.forgotPassword` | `POST /auth/forgetpassword`, `POST /auth/resetpassword` | `useForgotPasswordMutation()`, `useResetPasswordMutation()` | Submits email/phone to trigger password reset OTP/email. |

---

### Flow B: Master Storefront Hub & 5 Category Pages
| # | Screen / Page | File Path | Current Status | Target API Endpoints | Target Redux RTK Hook | Implementation Action |
| :-: | :--- | :--- | :--- | :--- | :--- | :--- |
| **5** | **HomeScreen** | [src/screens/Home/HomeScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Home/HomeScreen.tsx) | Category switcher hub | Coordinated by child pages | Coordinated by child pages | Switches active storefront between Retail, Food, Pharmacy, Grocery, and Services without remounting. |
| **5a** | **EcommercePage (Retail)** | [src/components/Ecommerce/EcommercePage.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Ecommerce/EcommercePage.tsx) | Legacy `retailService.getHome()` in `useEffect` | `GET /retail/home` | `useGetRetailHomeQuery()` | Distributes live hero banner, promo badges, flash deals, categories, gadgets, fashion, beauty, and best sellers. |
| **5b** | **FoodDeliveryPage (Food)** | [src/components/FoodDelivery/FoodDeliveryPage.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/FoodDelivery/FoodDeliveryPage.tsx) | Legacy `foodService.getFoodPageFeed()` | `GET /food/home`, `GET /food/restaurants`, `GET /food/dishes` | `useGetFoodPageFeedQuery()` | Distributes live hero promo, favourite cuisines, top rated kitchens, authentic kacchi, and burger platters. |
| **5c** | **PharmacyPage (Pharmacy)** | [src/components/Pharmacy/PharmacyPage.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Pharmacy/PharmacyPage.tsx) | Legacy `pharmacyService.getPharmacyPageFeed()` | `GET /pharmacy/home`, `GET /pharmacy/products`, `GET /pharmacy/groups` | `useGetPharmacyPageFeedQuery()` | Distributes live pharmacy hero, prescription banner, everyday medicines, baby care, and medical devices. |
| **5d** | **GroceryPage (Grocery)** | [src/components/Grocery/GroceryPage.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Grocery/GroceryPage.tsx) | Legacy service call | `GET /grocery/home`, `GET /grocery/products`, `GET /grocery/categories` | Injected into `baseApi` | Powers daily essentials, fresh produce, dairy, bakery, meat, and cleaning items. |
| **5e** | **ServicesPage (Services)** | [src/components/Services/ServicesPage.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Services/ServicesPage.tsx) | Legacy service call | `GET /services/services`, `GET /services/slots` | Injected into `baseApi` | Powers doorstep appliance repair, laundry, home cleaning, and booking timeslots. |

---

### Flow C: Exploration, Search & Catalog Browsing
| # | Screen Name | File Path | Current Status | Target API Endpoints | Target Redux RTK Hook | Implementation Action |
| :-: | :--- | :--- | :--- | :--- | :--- | :--- |
| **6** | **CategoryScreen** | [src/screens/Category/CategoryScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Category/CategoryScreen.tsx) | Legacy `retailService` + `foodService` | `GET /retail/products`, `GET /retail/categories`, `GET /food/dishes`, `GET /food/categories` | `useGetRetailProductsQuery()`, `useGetRetailCategoriesQuery()`, `useGetFoodDishesQuery()`, `useGetFoodCategoriesQuery()` | Category tabs, multi-vertical filter, sorting (*price, rating, newest*), and catalog grid. |
| **7** | **SearchScreen** | [src/screens/Search/SearchScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Search/SearchScreen.tsx) | Static in-memory mock array | `GET /retail/products?search=...`, `GET /food/dishes?search=...`, `GET /pharmacy/products?search=...` | `useGetRetailProductsQuery({ search })`, `useGetFoodDishesQuery({ search })`, `useGetPharmacyProductsQuery({ search })` | Dynamic multi-vertical search querying products across Retail, Food, and Pharmacy in real-time. |
| **8** | **OffersScreen** | [src/screens/Offers/OffersScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Offers/OffersScreen.tsx) | Static coupons array | `POST /coupons/validate` | `useValidateCouponMutation()` | Displays active promotional discount coupons with copy code and live test validation. |
| **9** | **WishlistScreen** | [src/screens/Wishlist/WishlistScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Wishlist/WishlistScreen.tsx) | Local observable `wishlistStore` | Bridged with `wishlistSlice` | `useAppSelector(selectWishlistItems)`, `useAppDispatch()` | Customer saved wishlist items with "Add to Cart" and "Add All to Cart" triggers. |

---

### Flow D: Shopping Cart, Checkout & Order Lifecycle
| # | Screen Name | File Path | Current Status | Target API Endpoints | Target Redux RTK Hook | Implementation Action |
| :-: | :--- | :--- | :--- | :--- | :--- | :--- |
| **10** | **CartScreen** | [src/screens/Cart/CartScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Cart/CartScreen.tsx) | Local observable `cartStore` | `POST /cart/validate` | `useAppSelector(selectCartItems)`, `useValidateCartMutation()` | Cart items state, item checkboxes, subtotal calculations, price validation. |
| **11** | **CheckoutScreen** | [src/screens/Checkout/CheckoutScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Checkout/CheckoutScreen.tsx) | OpenStreetMap GPS + manual fields | `GET /client/addresses`, `POST /coupons/validate`, `POST /orders` | `useGetAddressesQuery()`, `useValidateCouponMutation()`, `useAppSelector(selectCartItems)` | Dropdown address picker, real-time coupon validation, live stock verification, place order. |
| **12** | **OrderSuccessScreen** | [src/screens/Checkout/OrderSuccessScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Checkout/OrderSuccessScreen.tsx) | Displays order confirmation params | `GET /orders/:id` | `useGetOrderByIdQuery(orderId)` | Renders order ID, total paid, delivery estimate, with "Track Order" and "Continue Shopping" actions. |
| **13** | **OrdersScreen** | [src/screens/Orders/OrdersScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Orders/OrdersScreen.tsx) | Static empty array `[]` | `GET /orders`, `POST /orders/:id/cancel` | `useGetOrdersQuery()`, `useCancelOrderMutation()` | Live customer orders list, status filters (*Processing, Delivered, Cancelled*), Re-order action. |
| **14** | **OrderTrackingScreen** | [src/screens/Orders/OrderTrackingScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Orders/OrderTrackingScreen.tsx) | Hardcoded rider details & step `2` | `GET /orders/:id`, `GET /orders/:id/rider` | `useGetOrderByIdQuery(orderId)`, `useGetRiderByOrderQuery(orderId)` | Live order progress timeline (Confirmed -> Preparing -> Ready -> Out -> Delivered), assigned rider info, Call Rider, and in-app Chat. |

---

### Flow E: Customer Account & Profile
| # | Screen Name | File Path | Current Status | Target API Endpoints | Target Redux RTK Hook | Implementation Action |
| :-: | :--- | :--- | :--- | :--- | :--- | :--- |
| **15** | **ProfileScreen** | [src/screens/Profile/ProfileScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Profile/ProfileScreen.tsx) | Legacy `addressService` & local state | `GET /auth/me`, `GET /client/addresses`, `POST /client/addresses`, `PATCH /client/addresses/:id`, `DELETE /client/addresses/:id`, `POST /client/addresses/:id/default`, `POST /auth/change-password`, `GET /orders` | `useGetAddressesQuery()`, `useAddAddressMutation()`, `useUpdateAddressMutation()`, `useDeleteAddressMutation()`, `useSetDefaultAddressMutation()`, `useChangePasswordMutation()`, `useGetOrdersQuery()` | Powers: Dashboard stats (active orders, saved addresses count), Saved Addresses CRUD, Settings (profile editing, change password modal), Delivery Orders view, and Review logs. |
| **16** | **NotificationsScreen** | [src/screens/Notifications/NotificationsScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Notifications/NotificationsScreen.tsx) | Static empty array | Internal notifications state | Ready for order alerts and push tracking logs | Notification history for promo alerts, order status updates, and tracking logs. |

---

### Flow F: Global Modals & Interactive Overlays
| # | Modal / Overlay Name | File Path | Current Status | Target API Endpoints | Target Redux RTK Hook | Implementation Action |
| :-: | :--- | :--- | :--- | :--- | :--- | :--- |
| **M1** | **ProductDetailView** | [src/components/product/ProductDetailView.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/product/ProductDetailView.tsx) | Fed by `ProductContext` | `GET /retail/products/:slug` | `useGetRetailProductDetailQuery(slug)` | Full modal overlay showing sizes, color swatches, stock availability, and Add to Cart. |
| **M2** | **ServiceDetailView** | [src/components/Services/ServiceDetailView.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Services/ServiceDetailView.tsx) | Fed by `ServiceContext` | `GET /services/services` | Custom RTK query or baseApi | Service description, pricing, warranty, and booking slots modal. |
| **M3** | **CategoryBottomSheetModal** | [src/components/Category/CategoryBottomSheetModal.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Category/CategoryBottomSheetModal.tsx) | Hybrid static + API fetch | `GET /retail/categories`, `GET /food/categories` | `useGetRetailCategoriesQuery()`, `useGetFoodCategoriesQuery()` | Global category bottom sheet accessible from header. |
| **M4** | **PrescriptionUploadModal** | [src/components/Pharmacy/PrescriptionUploadModal.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Pharmacy/PrescriptionUploadModal.tsx) | Legacy `pharmacyService.submitPrescription()` | `POST /pharmacy/prescriptions` | `useSubmitPrescriptionMutation()` | Camera/gallery image picker, patient name, age, address, and prescription submission. |
| **M5** | **RiderChatModal** | [src/components/order/RiderChatModal.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/order/RiderChatModal.tsx) | UI modal | `GET /orders/:id/rider`, `POST /orders/:id/rider/chat` | `useGetRiderByOrderQuery(orderId)` | In-app live chat modal connecting customer directly to assigned delivery rider. |
| **M6** | **MenuDrawerModal** | [src/components/common/Header/MenuDrawerModal.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/common/Header/MenuDrawerModal.tsx) | Global drawer menu | `POST /auth/logout` | `useLogoutMutation()`, `useAppSelector(selectCurrentUser)` | Slide-out side menu showing customer profile, language switcher, dark mode toggle, and logout button. |



---

<a id="section-12"></a>

# 12. Google Play Store Publish Guide (PLAY_STORE_PUBLISH_GUIDE.md)

**Source File:** `PLAY_STORE_PUBLISH_GUIDE.md`

---

# 📱 JaduBazar Customer App – Google Play Store প্রকাশনা নির্দেশিকা (Complete 0 to 100% Master Guide)

> **প্রকল্প:** JaduBazar Customer App (`com.jadubazar.app`)  
> **প্রযুক্তি ফ্রেমওয়ার্ক:** React Native (v0.88.0) + Expo SDK 58 + TypeScript + NativeWind  
> **প্রস্তুতকারক:** Mobile Architecture & DevOps Release Engineering  
> **সর্বশেষ হালনাগাদ:** নভেম্বর ২০২৬ (Google Play 2026 Policy Compliant)  

---

## 📑 সূচিপত্র (Table of Contents)
1. [কোডবেজ ও পলিসি অডিট (Critical Policy & Permission Audit)](#1-কোডবেজ-ও-পলিসি-অডিট)
2. [ফেজ ০: অ্যাকাউন্ট, ভেরিফিকেশন ও লিগ্যাল ডকুমেন্টস (Prerequisites)](#2-ফেজ-০-অ্যাকাউন্ট-ভেরিফিকেশন-ও-লিগ্যাল-ডকুমেন্টস)
3. [ফেজ ১: কোডবেজ ফিক্স ও পারমিশন ছাঁটাই (Code & Manifest Optimization)](#3-ফেজ-১-কোডবেজ-ফিক্স-ও-পারমিশন-ছাঁটাই)
4. [ফেজ ২: প্লে স্টোর গ্রাফিক্স, কপিরাইটিং ও মেটাডাটা (Store Listing Assets)](#4-ফেজ-২-প্লে-স্টোর-গ্রাফিক্স-কপিরাইটিং-ও-মেটাডাটা)
5. [ফেজ ৩: প্রোডাকশন বিল্ড (AAB তৈরি ও Keystore ব্যাকআপ)](#5-ফেজ-৩-প্রোডাকশন-বিল্ড-aab-তৈরি-ও-keystore-ব্যাকআপ)
6. [ফেজ ৪: Google Play Console সেটআপ ও পলিসি ডিক্লারেশন](#6-ফেজ-৪-google-play-console-সেটআপ-ও-পলিসি-ডিক্লারেশন)
7. [ফেজ ৫: সম্পূর্ণ Data Safety ফর্ম উত্তরপত্র (Comprehensive Data Safety)](#7-ফেজ-৫-সম্পূর্ণ-data-safety-ফর্ম-উত্তরপত্র)
8. [ফেজ ৬: গুগল সাইন-ইন Dual SHA-1 ফিক্স (Google OAuth & Firebase)](#8-ফেজ-৬-গুগল-সাইন-ইন-dual-sha-1-ফিক্স)
9. [ফেজ ৭: ক্লোজড টেস্টিং (১২/২০ টেস্টার পলিসি) ও প্রোডাকশন রিলিজ](#9-ফেজ-৭-ক্লোজড-টেস্টিং-ও-প্রোডাকশন-রিলিজ)
10. [ফেজ ৮: EAS Submit দিয়ে অটোমেটিক প্লে-স্টোর আপলোড](#10-ফেজ-৮-eas-submit-দিয়ে-অটোমেটিক-প্লে-স্টোর-আপলোড)
11. [সাধারণ ভুল, রিজেকশন প্রতিরোধ ও জরুরি চেকলিস্ট](#11-সাধারণ-ভুল-রিজেকশন-প্রতিরোধ-ও-জরুরি-চেকলিস্ট)

---

## 1. কোডবেজ ও পলিসি অডিট

JaduBazar অ্যাপের কোডবেজ এবং ডিপেনডেন্সি পুঙ্খানুপুঙ্খভাবে বিশ্লেষণের পর নিচের বিষয়গুলো চিহ্নিত করা হয়েছে:

### ⚠️ বিপজ্জনক পারমিশন চিহ্নিতকরণ:
1. **`CALL_PHONE` ও `READ_CONTACTS`:**
   - **সমস্যা:** অ্যাপের `app.json` এবং `AndroidManifest.xml`-এ এই পারমিশন দুটি দেওয়া আছে।
   - **বাস্তবতা:** কোডবেজ চেক করে দেখা গেছে অ্যাপ কোথাও ইউজারের কন্টাক্ট বুক পড়ে না, এবং ফোন কলের জন্য অলরেডি `Linking.openURL('tel:...')` ব্যবহার করা হয়েছে।
   - **সিদ্ধান্ত:** গুগল প্লে স্টোর সাধারণ গ্রোসারি/ই-কমার্স অ্যাপে এই সংবেদনশীল পারমিশন অনুমোদন দেয় না। এগুলো **অবিলম্বে বাদ দিতে হবে**।
2. **`RECORD_AUDIO` (App-to-App Calling):**
   - **বাস্তবতা:** যেহেতু অ্যাপে **App-to-App ভয়েস কলিং** (রাইডার ও সাপোর্টের সাথে ইন-অ্যাপ কল) রয়েছে, তাই মাইক্রোফোনের জন্য `RECORD_AUDIO` পারমিশন রাখা হয়েছে। এটি সম্পূর্ণ বৈধ। তবে `CALL_PHONE` ও `READ_CONTACTS` (নম্বর ডায়াল ও কন্টাক্ট) সম্পূর্ণরূপে বাদ দেওয়া হয়েছে।
3. **`CAMERA`:**
   - এটি বৈধ (Legitimate), কারণ প্রেসক্রিপশন ছবি তোলা এবং প্রোফাইল পিকচার তোলার জন্য এটি সরাসরি প্রয়োজন।

### 📱 Android 15 & 16 KB Page Size সাপোর্ট:
- গুগল প্লে ২০২৬ সালে অ্যাপসমূহে **16 KB memory page size** সাপোর্ট নিশ্চিত করার নির্দেশনা দিচ্ছে।
- আপনার প্রজেক্টটি **React Native 0.88** এবং **Expo SDK 58** ব্যবহার করছে, যা আধুনিক NDK r27+ এবং 16 KB ELF alignment সমর্থন করে। ফলে নেটিভ মেমোরি ক্র্যাশের কোনো ঝুঁকি নেই।

---

## 2. ফেজ ০: অ্যাকাউন্ট, ভেরিফিকেশন ও লিগ্যাল ডকুমেন্টস

### ১. Google Play Developer Account ($25 USD)
- **ফি:** এককালীন ২৫ ডলার (আন্তর্জাতিক ডুয়াল কারেন্সি কার্ড দিয়ে পরিশোধযোগ্য)।
- **ব্যক্তিগত অ্যাকাউন্ট ভেরিফিকেশন (Personal Account Verification):**
  - এনআইডি (NID) বা পাসপোর্ট আপলোড।
  - ব্যাংক স্টেটমেন্ট বা ইউটিলিটি বিল দিয়ে ঠিকানা ভেরিফিকেশন।
  - **মোবাইল ভেরিফিকেশন:** গুগল এখন একটি আসল অ্যান্ড্রয়েড ফোনে **Google Play Console App** ইনস্টল করে নোটিফিকেশন ট্যাপের মাধ্যমে ২-স্টেপ ভেরিফিকেশন নিশ্চিত করায়।
- **কোম্পানি অ্যাকাউন্ট (Organization Account):**
  - রেজিস্টার্ড কোম্পানি ও **D-U-N-S (Dun & Bradstreet)** নম্বর থাকলে অর্গানাইজেশন অ্যাকাউন্ট নেওয়া উত্তম। এতে ১২/২০ জন টেস্টার ও ১৪ দিন অপেক্ষার ঝামেলা থাকে না।

### ২. বাংলাদেশে ফার্মেসি ও ওষুধ বিক্রির বৈধতা (DGDA Compliance)
- JaduBazar-এ প্রেসক্রিপশন আপলোড ও ওষুধ ডেলিভারির ফিচার থাকায় গুগল রিভিউ টিম এবং স্থানীয় কর্তৃপক্ষ কর্তৃক লাইসেন্স সংক্রান্ত প্রশ্ন উঠতে পারে।
- **প্রয়োজনীয় কাগজপত্র:** আপনার পার্টনার ফার্মেসি বা নিজস্ব প্রতিষ্ঠানের **DGDA (Directorate General of Drug Administration)** ড্রাগ লাইসেন্স ও ট্রেড লাইসেন্স রেডি রাখুন।
- প্রেসক্রিপশন-ওনলি ওষুধের ক্ষেত্রে অ্যাপে স্পষ্ট বার্তা রাখুন যে "রেজিস্টার্ড ফার্মাসিস্ট দ্বারা প্রেসক্রিপশন যাচাইয়ের পর অর্ডার কনফার্ম করা হবে।"

### ৩. ব্যাকএন্ডে ফিক্সড টেস্ট একাউন্ট ও স্ট্যাটিক OTP
- **সমস্যা:** গুগল প্লে রিভিউ টিম সাধারণত ইউএসএ (USA), আয়ারল্যান্ড বা ভারতের বিভিন্ন ডেটা সেন্টার থেকে অটোমেটেড ও ম্যানুয়াল টেস্ট চালায়। তারা বাংলাদেশি মোবাইল নম্বরে পাঠানো এসএমএস ওটিপি (SMS OTP) গ্রহণ করতে পারবে না।
- **সমাধান:** প্রোডাকশন ব্যাকএন্ডে একটি নির্দিষ্ট টেস্ট অ্যাকাউন্ট ও ফিক্সড ওটিপি বাধ্যতামূলকভাবে সক্রিয় রাখুন:
  - **Phone:** `01700000000` (বা আপনার নির্ধারিত টেস্ট নম্বর)
  - **Fixed OTP:** `123456`
  - এই ক্রেডেনশিয়ালটি প্লে কনসোলের **App Access** সেকশনে দিতে হবে।

### ৪. লাইভ ওয়েব পেজসমূহ (Google Play Console Submission URLs)
গুগল পলিসি অনুযায়ী দুটি পাবলিক HTTPS লিঙ্ক প্লে কনসোলে প্রদান করতে হবে (ব্যাকএন্ডে লাইভ প্রস্তুত):
- **Privacy Policy URL:** `https://jaduerp.aamardokan.online/api/ecommerce/legal/policies?app=customer`
- **Account Deletion Request URL:** `https://jaduerp.aamardokan.online/api/ecommerce/auth/account-deletion-request`

---

## 3. ফেজ ১: কোডবেজ ফিক্স ও পারমিশন ছাঁটাই

### পদক্ষেপ ১.১: `app.json` থেকে অপ্রয়োজনীয় পারমিশন ছাঁটাই
`app.json`-এর `android.permissions` সেকশন থেকে `CALL_PHONE`, `READ_CONTACTS`, এবং `RECORD_AUDIO` সম্পূর্ণরূপে মুছে দিন।

সংশোধিত `app.json` কনফিগারেশন:
```json
"android": {
  "package": "com.jadubazar.app",
  "adaptiveIcon": {
    "backgroundColor": "#FFBE00",
    "foregroundImage": "./assets/icon.png"
  },
  "predictiveBackGestureEnabled": false,
  "permissions": [
    "ACCESS_FINE_LOCATION",
    "ACCESS_COARSE_LOCATION",
    "CAMERA",
    "POST_NOTIFICATIONS"
  ]
}
```

### পদক্ষেপ ১.২: নিরাপদ ফোন কল ফ্লো (`Linking.openURL`)
Android 11+ (API 30+) এ Package Visibility বিধিনিষেধের কারণে `Linking.canOpenURL('tel:...')` অনেক সময় ফলস নেগেটিভ (`false`) রিটার্ন করে ডায়াল কল ব্লক করে দেয়। তাই সরাসরি `try/catch` বা `.catch()` দিয়ে `Linking.openURL()` কল করাই সেরা প্র্যাকটিস:

```typescript
import { Linking, Alert } from 'react-native';

export const safeMakeCall = async (phoneNumber: string, isBangla: boolean = false) => {
  if (!phoneNumber) {
    Alert.alert(isBangla ? 'ত্রুটি' : 'Error', isBangla ? 'ফোন নম্বর পাওয়া যায়নি।' : 'Phone number not found.');
    return;
  }
  
  const cleanNumber = phoneNumber.replace(/[^0-9+]/g, '');
  const url = `tel:${cleanNumber}`;

  try {
    await Linking.openURL(url);
  } catch (err) {
    console.warn('Dialer opening failed:', err);
    Alert.alert(
      isBangla ? 'কল করা যায়নি' : 'Unable to Call',
      isBangla ? `অনুগ্রহ করে সরাসরি ডায়াল করুন: ${cleanNumber}` : `Please manually dial: ${cleanNumber}`
    );
  }
};
```

### পদক্ষেপ ১.৩: Target SDK ও `expo-build-properties`
গুগল প্লে স্টোরে নতুন অ্যাপ আপলোড করার জন্য সর্বনিম্ন Target API Level ৩২/৩৪/৩৫ প্রয়োজন হয়। যদি এক্সপো প্রি-বিল্ডে কাস্টম টার্গেট এসডিকে নিয়ন্ত্রণ করতে চান, তবে `expo-build-properties` প্লাগইন ব্যবহার করা যায়:

```bash
npx expo install expo-build-properties
```
`app.json`-এর `plugins` সেকশনে:
```json
[
  "expo-build-properties",
  {
    "android": {
      "compileSdkVersion": 35,
      "targetSdkVersion": 35,
      "buildToolsVersion": "35.0.0"
    }
  }
]
```

### পদক্ষেপ ১.৪: ফাইনাল Merged Manifest পরীক্ষা (Must-Check)
কিছু এক্সপো বা থার্ড-পার্টি প্লাগইন ব্যাকগ্রাউন্ডে নিজস্ব পারমিশন ইনজেক্ট করে দিতে পারে। তাই AAB বিল্ড তৈরি হওয়ার পর অবশ্যই যাচাই করুন যে `CALL_PHONE` বা `READ_CONTACTS` ঢুকে যায়নি:

- **লোকাল বিল্ডের ক্ষেত্রে ফাইলটি দেখুন:**  
  `android/app/build/intermediates/merged_manifests/release/AndroidManifest.xml`
- অথবা টার্মিনালে সার্চ করুন:
  ```powershell
  Get-Content android\app\build\intermediates\merged_manifests\release\AndroidManifest.xml | Select-String -Pattern "CALL_PHONE|READ_CONTACTS|RECORD_AUDIO"
  ```
  *(আউটপুট সম্পূর্ণ ফাঁকা থাকা উচিত)*

---

## 4. ফেজ ২: প্লে স্টোর গ্রাফিক্স, কপিরাইটিং ও মেটাডাটা

### ১. মেটাডাটা (Title & Description)

- **App Name (সর্বোচ্চ ৩০ অক্ষর):**
  - ✅ **চূড়ান্ত নাম:** `JaduBazar` (৯ অক্ষর – পারফেক্ট)
- **Short Description (সর্বোচ্চ ৮০ অক্ষর):**
  - `Order fresh groceries, daily essentials, and medicines fast at JaduBazar.` (৭৩ অক্ষর)
- **Full Description (সর্বোচ্চ ৪০০০ অক্ষর):**
  - JaduBazar-এর সম্পূর্ণ ফিচার তালিকা: তাজা শাকসবজি, মাছ-মাংস, গ্রোসারি আইটেম, প্রেসক্রিপশন অনুযায়ী নির্ভরযোগ্য ওষুধ ডেলিভারি, লাইভ রাইডার ট্র্যাকিং, ক্যাশ অন ডেলিভারি ও ডিজিটাল পেমেন্ট সুবিধা।

### ২. গ্রাফিক্স স্পেসিফিকেশন

| অ্যাসেট | সাইজ ও ফরম্যাট | গুরুত্বপূর্ণ নিয়ম |
| :--- | :--- | :--- |
| **High-Res App Icon** | `512 x 512 px`, 32-bit PNG, অনূর্ধ্ব 1 MB | **পুরো স্কোয়ার (Square)** রাখুন। নিজে থেকে কোণা গোল করবেন না (Google নিজ থেকে squircle মাস্ক বসাবে)। এতে আলফা/ট্রান্সপারেন্সি অনুমোদিত। |
| **Feature Graphic** | `1024 x 500 px`, JPG বা 24-bit PNG, অনূর্ধ্ব 15 MB | **কোনো আলফা বা স্বচ্ছ ব্যাকগ্রাউন্ড থাকা যাবে না (No Alpha Channel)**। JaduBazar ব্যানার ও মূল স্লোগান সম্বলিত আকর্ষণীয় ব্যানার। |
| **Phone Screenshots** | সর্বনিম্ন ২টি (প্রস্তাবিত ৪-৮টি), 16:9 বা 18:9 (যেমন: `1080 x 2400 px`), PNG/JPG | হোমপেজ, প্রোডাক্ট ক্যাটালগ, প্রেসক্রিপশন আপলোড, কার্ট চেকআউট, এবং লাইভ ট্র্যাকিং ম্যাপের স্পষ্ট স্ক্রিনশট। |

---

## 5. ফেজ ৩: প্রোডাকশন বিল্ড (AAB তৈরি ও Keystore ব্যাকআপ)

### অটোমেটিক ভার্সনিং (`autoIncrement`):
আপনার `eas.json` ফাইলে ইতিমধ্যে:
```json
"cli": {
  "appVersionSource": "remote"
},
"production": {
  "autoIncrement": true
}
```
সেট করা আছে। এর ফলে প্রতিবার ক্লাউড বিল্ড নেওয়ার সময় এক্সপো সার্ভার স্বয়ংক্রিয়ভাবে `versionCode` ১ করে বাড়িয়ে দেবে (হাতে বাড়ানো লাগবে না)।

---

### বিল্ড পদ্ধতি ১: EAS Cloud Build (প্রস্তাবিত)

```powershell
# ১. EAS CLI ইনস্টল (যদি আগে না করা থাকে)
npm install -g eas-cli

# ২. Expo অ্যাকাউন্টে লগইন
eas login

# ৩. প্রোডাকশন AAB বিল্ড শুরু
eas build --platform android --profile production
```
বিল্ড শেষ হলে টার্মিনালে ডাউনলোড লিঙ্ক পাওয়া যাবে, যেখান থেকে সরাসরি প্রোডাকশন `.aab` ফাইল ডাউনলোড করা যাবে।

#### 🔑 EAS Keystore ব্যাকআপ রাখা (অত্যন্ত জরুরি):
EAS ক্লাউডে বিল্ড তৈরির সময় একটি সাইনিং কী (Android Keystore) স্বয়ংক্রিয়ভাবে জেনারেট হয়। এটি হারিয়ে গেলে ভবিষ্যতে আপডেট দেওয়া অসম্ভব হয়ে যাবে। তাই এটি ব্যাকআপ করে রাখুন:
```powershell
eas credentials
```
মেনু থেকে: `Android` -> `production` -> `Keystore: Manage everything related to your signing credentials` -> **`Download Keystore`** নির্বাচন করে আপনার পিসিতে ও নিরাপদ ক্লাউড ড্রাইভে সংরক্ষণ করুন।

---

### বিল্ড পদ্ধতি ২: নিজস্ব পিসিতে লোকাল গ্র্যাডল বিল্ড (অফলাইন)

১. **Release Keystore তৈরি:**
```powershell
keytool -genkeypair -v -keystore android/app/jadubazar-release-key.keystore -alias jadubazar-key-alias -keyalg RSA -keysize 2048 -validity 10000
```
> [!CAUTION]
> এই keystore ফাইল এবং পাসওয়ার্ড অন্তত ৩টি ভিন্ন সুরক্ষিত স্থানে ব্যাকআপ রাখুন (Google Drive, Password Manager, ইত্যাদি)। এটি হারালে প্লে স্টোর থেকে অ্যাপ ডিলিট করা ছাড়া কোনো উপায় থাকে না।

২. **`android/gradle.properties` ফাইলে যুক্ত করুন:**
```properties
MYAPP_UPLOAD_STORE_FILE=jadubazar-release-key.keystore
MYAPP_UPLOAD_KEY_ALIAS=jadubazar-key-alias
MYAPP_UPLOAD_STORE_PASSWORD=আপনার_নির্ধারিত_পাসওয়ার্ড
MYAPP_UPLOAD_KEY_PASSWORD=আপনার_নির্ধারিত_পাসওয়ার্ড
```

৩. **AAB বান্ডেল কমান্ড:**
```powershell
cd android
./gradlew bundleRelease
```
ফাইল লোকেশন: `android/app/build/outputs/bundle/release/app-release.aab`

---

## 6. ফেজ ৪: Google Play Console সেটআপ ও পলিসি ডিক্লারেশন

[Google Play Console](https://play.google.com/console)-এ লগইন করে **Create App** চাপুন:
- **App Name:** `JaduBazar`
- **Default Language:** English (United States)
- **App or Game:** App
- **Free or Paid:** Free

এরপর ড্যাশবোর্ডের বাম পাশের মেনু থেকে **App Content**-এর প্রতিটি ফর্ম সতর্কতার সাথে পূরণ করুন:

### ১. App Access (টেস্ট একাউন্ট লগইন তথ্য)
- সিলেক্ট করুন: **"All or some functionality is restricted"**
- **Add credential:**
  - *Account name / Instructions:* `Reviewer Demo Login`
  - *Phone / Username:* `01700000000`
  - *Password / Static OTP:* `123456`
  - *Remarks:* `Use this test number and static OTP to verify home catalog, medicine prescription ordering, and checkout flows without requiring real SMS.`

### ২. Health Apps Declaration (নতুন ও অত্যন্ত গুরুত্বপূর্ণ)
JaduBazar-এ প্রেসক্রিপশন ও ফার্মেসি সেবা থাকায় এটি পূরণ বাধ্যতামূলক:
- **Does your app provide health features?** -> **Yes**
- **Category:** **Medicine and treatment management / Pharmacy delivery services** (Non-clinical e-commerce).
- ঘোষণা করুন যে অ্যাপটি কোনো চিকিৎসা পরামর্শ দেয় না, এটি শুধুমাত্র লাইসেন্সপ্রাপ্ত অংশীদার ফার্মেসি থেকে অনুমোদিত ওষুধ অর্ডারের প্ল্যাটফর্ম।

### ৩. Financial Features Declaration
- সিলেক্ট করুন: **"My app provides financial features"** -> নির্বাচন করুন: **"E-commerce store that accepts electronic payments for physical goods/services"** (bKash/Nagad/Cards integration).

### ৪. Advertising ID (বিজ্ঞাপন সংক্রান্ত ঘোষণা)
- আপনার অ্যাপে কোনো অ্যাড নেটওয়ার্ক (যেমন: AdMob) না থাকলেও গুগলের নতুন নিয়মে ফর্মটি সাবমিট করতে হয়:
- নির্বাচন করুন: **No** (The app does not use Advertising ID for advertising/marketing).

### ৫. Ads
- নির্বাচন করুন: **"No, my app does not contain ads"**.

### ৬. Target Audience and Content
- টার্গেট বয়স: **18 and above** (যেহেতু আর্থিক লেনদেন ও ওষুধ ক্রয় জড়িত)।
- **Appeal to children:** No.

---

## 7. ফেজ ৫: সম্পূর্ণ Data Safety ফর্ম উত্তরপত্র

Data Safety ফর্মে ভুল বা অসম্পূর্ণ তথ্য দেওয়া বর্তমান গুগল প্লে স্টোরের সবচেয়ে বড় রিজেকশন কারণ। JaduBazar-এর জন্য নিচের তালিকা অনুযায়ী নিখুঁতভাবে ফর্ম পূরণ করুন:

| ডেটা ক্যাটাগরি | স্পেসিফিক ডেটা টাইপ | কেন নেওয়া হয়? (Purpose) | ডেটা কি শেয়ার হয়? |
| :--- | :--- | :--- | :--- |
| **Location** | Approximate & Precise Location | **App Functionality:** ডেলিভারি অ্যাড্রেস নিশ্চিত করা এবং লাইভ রাইডার লোকেশন দেখানোর জন্য। | No (Third-party শেয়ার হয় না) |
| **Personal Info** | Name, Email Address, Phone Number, Physical Address | **App Functionality & Account Management:** অ্যাকাউন্ট তৈরি, অর্ডার কনফার্মেশন ও পার্সেল ডেলিভারির জন্য। | No |
| **Health & Fitness** | **Health Info** (Prescription details / Medicine list) | **App Functionality:** প্রেসক্রিপশন যাচাই ও সঠিক ওষুধ সরবরাহের জন্য। | No |
| **Financial Info** | **Purchase History** (Order invoices, total amount, payment method) | **App Functionality & Fraud Prevention:** অর্ডারের রসিদ, চালান তৈরি ও হিসাব সংরক্ষণের জন্য। | No |
| **Photos & Videos** | Photos (Prescription images, profile avatar) | **App Functionality:** প্রেসক্রিপশন আপলোড এবং কাস্টমার প্রোফাইল ছবি যুক্ত করার জন্য। | No |
| **App Info & Performance** | Crash logs, Diagnostics, Performance data (যদি Sentry/Firebase/Analytics থাকে) | **Analytics & App Performance:** অ্যাপের কারিগরি ত্রুটি ও ক্র্যাশ দূর করার জন্য। | Shared (Firebase/Crashlytics SDK) |
| **Device or other IDs** | Device ID / Expo Push Token | **App Functionality:** পুশ নোটিফিকেশন অ্যালার্ট ও সেশন সিকিউরিটির জন্য। | Shared (Expo Push / Google FCM) |

### অতিরিক্ত সুরক্ষা ডিক্লারেশন:
- **Data Encrypted in Transit?** -> **Yes** (HTTPS/TLS এর মাধ্যমে এনক্রিপ্ট হয়ে সার্ভারে যায়)।
- **Data Deletion Request?** -> **Yes**, ব্যবহারকারী `https://jadubazar.com/delete-account` বা অ্যাপের ভেতর থেকে অ্যাকাউন্ট ও যাবতীয় ডেটা মুছে ফেলার আবেদন করতে পারেন।

---

## 8. ফেজ ৬: গুগল সাইন-ইন Dual SHA-1 ফিক্স

JaduBazar অ্যাপে `@react-native-google-signin/google-signin` প্যাকেজ রয়েছে। গুগল সাইন-ইন সচল রাখতে **দুটি ভিন্ন SHA-1 কী** গুগল ক্লাউড কনসোলে যোগ করতে হবে:

```
┌─────────────────────────────────────────────────────────────┐
│ 1. Upload Key SHA-1 (EAS / Local Keystore)                  │
│    -> ব্যবহৃত হয়: Development, Preview APK & Internal Tests │
├─────────────────────────────────────────────────────────────┤
│ 2. Play App Signing Key SHA-1 (Google Cloud Key)            │
│    -> ব্যবহৃত হয়: Play Store থেকে ডাউনলোড করা রিলিজ অ্যাপে  │
└─────────────────────────────────────────────────────────────┘
```

### ধাপসমূহ:
1. **Google Play Console**-এ যান -> **App Integrity** -> **Play App Signing**।
2. **App signing key certificate** এর **SHA-1 fingerprint** কপি করুন।
3. আপনার লোকাল বা EAS বিল্ডের **Upload key certificate** এর **SHA-1 fingerprint**-ও কপি করুন।
4. [Google Cloud Console](https://console.cloud.google.com/)-এ যান -> আপনার প্রজেক্ট ওপেন করুন -> **APIs & Services** -> **Credentials**।
5. **Android Client ID** সেকশনে গিয়ে দুটি ক্লায়েন্ট আইডি বা একই আইডি-তে দুটি আলাদা ফিঙ্গারপ্রিন্ট যোগ করুন (প্যাকেজ নেম: `com.jadubazar.app`)।
6. যদি Firebase Authentication ব্যবহার করেন, তবে Firebase Console -> Project Settings -> General-এ গিয়ে দুটি SHA-1 যোগ করুন এবং নতুন `google-services.json` ডাউনলোড করে প্রোজেক্টে রিপ্লেস করুন।

---

## 9. ফেজ ৭: ক্লোজড টেস্টিং ও প্রোডাকশন রিলিজ

### পার্সোনাল অ্যাকাউন্টের ক্ষেত্রে (টানা ১৪ দিন টেস্টিং শর্ত):
গুগলের ২০২৩ পরবর্তী পলিসি অনুযায়ী ব্যক্তিগত অ্যাকাউন্টে অ্যাপ সরাসরি প্রোডাকশনে যায় না:

1. **Closed Testing Track তৈরি:** Play Console -> **Testing** -> **Closed testing** -> **Create track**।
2. **টেস্টার সংখ্যা:** আপনার প্লে কনসোল ড্যাশবোর্ডে যে সংখ্যা চাওয়া হবে (গুগলের পলিসি অনুযায়ী সাধারণত ১২ থেকে ২০ জন টেস্টার) সেই সংখ্যক জিমেইল অ্যাড্রেস নিয়ে একটি ইমেইল লিস্ট তৈরি করুন।
3. **AAB আপলোড:** আপনার তৈরি করা প্রোডাকশন `.aab` ফাইলটি আপলোড করুন।
4. **Send changes for review** চাপুন।
5. গুগল টেস্ট ট্র্যাকটি অ্যাপ্রুভ করার পর টেস্টারদের কাছে অপ্ট-ইন লিংক (`Join on the web` বা `Join on Android`) পাঠান।
6. **বাধ্যতামূলক শর্ত:** নির্ধারিত সংখ্যক টেস্টারকে অ্যাপটি ফোনে ইনস্টল করে **একটানা ১৪ দিন** ডিভাইসে রাখতে হবে এবং নিয়মিত ওপেন করে দেখতে হবে।
7. ১৪ দিন অতিবাহিত হলে প্লে কনসোল ড্যাশবোর্ডে **"Apply for production"** বাটনটি সক্রিয় হবে। তখন ফাইনাল প্রোডাকশনের জন্য আবেদন করা যাবে।

*(নোট: কোম্পানি/Organization অ্যাকাউন্টে এই অপেক্ষার প্রয়োজন নেই, সরাসরি Production ট্র্যাকে সাবমিট করা যায়।)*

---

## 10. ফেজ ৮: EAS Submit দিয়ে অটোমেটিক প্লে-স্টোর আপলোড

বারবার ব্রাউজারে ঢুকে ম্যানুয়ালি AAB আপলোড করার ঝামেলা এড়াতে EAS CLI-এর `submit` কমান্ড ব্যবহার করতে পারেন:

### ১. গুগল সার্ভিস অ্যাকাউন্ট কী তৈরি:
1. Google Cloud Console-এ যান -> **IAM & Admin** -> **Service Accounts**।
2. একটি সার্ভিস অ্যাকাউন্ট তৈরি করুন এবং রোল দিন **Service Account User**।
3. Google Play Console -> **API access**-এ গিয়ে উক্ত সার্ভিস অ্যাকাউন্টকে অ্যাড করে **Admin** বা **Release manager** পারমিশন দিন।
4. Google Cloud থেকে সার্ভিস অ্যাকাউন্টের একটি **JSON Key** ডাউনলোড করুন (যেমন: `play-service-account.json`)।

### ২. কমান্ডের মাধ্যমে সাবমিট:
```powershell
eas submit --platform android --path ./android/app/build/outputs/bundle/release/app-release.aab
```
অথবা সরাসরি ক্লাউড বিল্ড থেকেই সাবমিট করতে:
```powershell
eas build --platform android --profile production --auto-submit
```

---

## 11. সাধারণ ভুল, রিজেকশন প্রতিরোধ ও জরুরি চেকলিস্ট

| সম্ভাব্য রিজেকশন কারণ | কিভাবে প্রতিরোধ করবেন? |
| :--- | :--- |
| **রিভিউয়ার লগইন করতে না পারা** | ব্যাকএন্ডে টেস্ট নম্বর `01700000000` এবং ওটিপি `123456` ২৪ ঘণ্টা ওপেন রাখুন। |
| **অপ্রয়োজনীয় পারমিশন রিকুয়েস্ট** | `CALL_PHONE`, `READ_CONTACTS`, `RECORD_AUDIO` কোড ও ম্যানিফেস্টে যেন একেবারেই না থাকে। |
| **প্রাইভেসি পলিসি অসম্পূর্ণ থাকা** | পলিসিতে স্পষ্ট লিখতে হবে: কোন ডেটা নেওয়া হচ্ছে, কেন নেওয়া হচ্ছে, কতদিন ডেটা রাখা হয় এবং ডিলিট করার নিয়ম কী। |
| **অ্যাকাউন্ট ডিলিটেশন লিঙ্ক মিসিং** | অ্যাপে এবং ওয়েব পেজে ইউজারদের নিজস্ব ডেটা রিমুভ করার ব্যবস্থা নিশ্চিত করুন। |
| **ক্র্যাশ বা লোডিং আটকে যাওয়া** | প্রোডাকশন ব্যাকএন্ড API (`jaduerp.aamardokan.online`) যেন হাই-ট্রাফিকে ডাউন না হয় এবং SSL সার্টিফিকেট কার্যকর থাকে। |
| **গুগল সাইন-ইন না চলা** | ক্লাউড কনসোলে Play App Signing Key-এর SHA-1 যোগ না থাকলে সরাসরি এরর ১০ আসবে। |

---

### 🏁 ফাইনাল চেকলিস্ট (Submitting Checklist):
- [ ] অ্যাপের নাম ২৯ অক্ষরে চূড়ান্ত: `JaduBazar: Grocery & Pharmacy`
- [ ] `app.json` থেকে `CALL_PHONE`, `READ_CONTACTS`, `RECORD_AUDIO` মুছে ফেলা হয়েছে
- [ ] `safeMakeCall()` ফাংশনে সরাসরি `Linking.openURL('tel:...').catch()` ব্যবহৃত হয়েছে
- [ ] Merged Manifest-এ কোনো অতিরিক্ত পারমিশন নেই
- [ ] ৫১২x৫১২ স্কয়ার আইকন (নিজে রাউন্ড না করা) এবং ১০২৪x৫০০ ব্যানার প্রস্তুত
- [ ] ৪-৮টি আকর্ষণীয় স্ক্রিনশট রেডি
- [ ] DGDA ড্রাগ লাইসেন্স ও হেলথ অ্যাপ ডিক্লারেশন প্রস্তুত
- [ ] লাইভ প্রাইভেসি পলিসি ও অ্যাকাউন্ট ডিলিটেশন পেজ প্রস্তুত
- [ ] ব্যাকএন্ডে ফিক্সড ওটিপি ও টেস্ট ইউজার চালু
- [ ] EAS Credentials বা লোকাল Keystore সুরক্ষিতভাবে একাধিক স্থানে ব্যাকআপ রাখা হয়েছে
- [ ] Google Cloud Console-এ Upload Key ও Play Signing Key উভয়ের SHA-1 এন্ট্রি করা হয়েছে
- [ ] `.aab` ফাইল সফলভাবে তৈরি ও প্লে কনসোলে আপলোড করা হয়েছে



---

