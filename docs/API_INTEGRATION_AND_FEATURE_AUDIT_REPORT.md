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
