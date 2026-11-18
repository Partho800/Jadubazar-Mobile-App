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
