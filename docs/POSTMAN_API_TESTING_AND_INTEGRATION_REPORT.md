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
