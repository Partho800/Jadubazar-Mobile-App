# JaduBazar Backend API Specification & Data Structures

**Base URL**: `https://<domain>/api/ecommerce`  
**Required Headers**:
```http
Accept: application/json
Content-Type: application/json
x-api-key: <API_SECRET_KEY>
Authorization: Bearer <customer_jwt_token>
```

---

## Quick Checklist (New vs Existing APIs)

| Status | Method & Endpoint | Purpose |
|---|---|---|
| **NEW** | `GET /app-config` | Admin-controlled default landing category (`ecommerce`/`grocery`/`food`/`pharmacy`/`services`) |
| **NEW** | `GET /popup-banner` | App entry promotional popup banner |
| **UPDATE** | `GET /retail/home` & `GET /retail/brands` | Add `bottomShowcase[]` (3 bottom cards) + `brands[]` |
| **UPDATE** | `GET /grocery/home` | Add `banner.images[]` (hero carousel), `promoBanners[]`, `bottomShowcase[]`, `brands[]` |
| **UPDATE** | `GET /pharmacy/home` | Add `banner.images[]` (hero carousel), `prescriptionBanner`, `promoBanners[]`, `bottomShowcase[]`, `brands[]` |
| **UPDATE** | `GET /food/home` & `POST /orders` | Support `preorderDishes[]` (`isPreOrder: true`), block `COD` for pre-orders, save `deliveryTime` |

---

## 1. Default Landing Category (Admin Controlled)

Determines which of the 5 verticals opens by default when a user launches the app.

- **Method & Endpoint**: `GET /app-config`
- **Auth**: Public (`x-api-key`)
- **Response (`200 OK`)**:
```json
{
  "success": true,
  "data": {
    "defaultCategory": "ecommerce",
    "categoryOrder": ["ecommerce", "grocery", "food", "pharmacy", "services"]
  }
}
```
- **Schema Rules**:
  - `defaultCategory` (`string`, required): `"ecommerce"` | `"grocery"` | `"food"` | `"pharmacy"` | `"services"`
  - `categoryOrder` (`string[]`, required): Display order of the 5 category slugs

---

## 2. App Entry Popup Banner

Promotional poster popup displayed immediately when the user opens the app.

- **Method & Endpoint**: `GET /popup-banner`
- **Auth**: Public (`x-api-key`)
- **Response (`200 OK`)**:
```json
{
  "success": true,
  "data": {
    "id": "popup-1",
    "isActive": true,
    "title": "Super Saver Monthly Deals",
    "titleBn": "সুপার সেভার মাসিক বাজার",
    "subtitle": "Mega discounts on daily essentials",
    "imageUrl": "/uploads/banners/entry-popup.jpg",
    "targetCategory": "grocery",
    "link": "/offers"
  }
}
```
- **Schema Rules**:
  - `isActive` (`boolean`, required): Shows popup when `true`; hides popup when `false`
  - `imageUrl` (`string`, required): Full URL or `/uploads/...` relative path
  - `targetCategory` (`string`, optional): `"ecommerce"` | `"grocery"` | `"food"` | `"pharmacy"` | `"services"`
  - `link` (`string`, optional): Deep link destination when tapped

---

## 3. Ecommerce Home, Banners & Brand Logo Carousel

### 3.1 Ecommerce Home Feed
- **Method & Endpoint**: `GET /retail/home`
- **Auth**: Public (`x-api-key`)
- **Response (`200 OK`)**:
```json
{
  "success": true,
  "data": {
    "banner": {
      "title": "Mega Sale",
      "images": [
        {
          "id": "ecom-hero-1",
          "imageUrl": "/uploads/banners/ecom-hero-1.jpg",
          "link": "/products?mode=ecommerce&promo=flash"
        },
        {
          "id": "ecom-hero-2",
          "imageUrl": "/uploads/banners/ecom-hero-2.jpg",
          "link": "/products?category=electronics"
        }
      ]
    },
    "topBanner": {
      "banner1": {
        "title": "Flash Deals",
        "subtitle": "Up to 50% Off",
        "image": "/uploads/banners/ecom-promo-1.jpg",
        "link": "/products?mode=ecommerce&promo=flash"
      },
      "banner2": {
        "title": "New Arrivals",
        "subtitle": "Trending Now",
        "image": "/uploads/banners/ecom-promo-2.jpg",
        "link": "/products?mode=ecommerce&sort=newest"
      }
    },
    "promoBanners": [
      {
        "id": "ecom-mid-1",
        "title": "Weekend Tech Deals",
        "imageUrl": "/uploads/banners/ecom-mid-1.jpg",
        "link": "/products?category=gadgets"
      }
    ],
    "bottomShowcase": [
      {
        "id": "ecom-show-1",
        "title": "Smart Gadgets",
        "titleBn": "স্মার্ট গ্যাজেটস",
        "subtitle": "Official Warranty",
        "imageUrl": "/uploads/showcase/ecom-1.jpg",
        "targetCategory": "ecommerce"
      },
      {
        "id": "ecom-show-2",
        "title": "Men & Women Fashion",
        "titleBn": "ফ্যাশন কালেকশন",
        "subtitle": "Up to 40% Off",
        "imageUrl": "/uploads/showcase/ecom-2.jpg",
        "targetCategory": "ecommerce"
      },
      {
        "id": "ecom-show-3",
        "title": "Home & Living",
        "titleBn": "হোম ও লিভিং",
        "subtitle": "Best Sellers",
        "imageUrl": "/uploads/showcase/ecom-3.jpg",
        "targetCategory": "ecommerce"
      }
    ]
  }
}
```

### 3.2 Ecommerce Brand Logo Carousel
- **Method & Endpoint**: `GET /retail/brands`
- **Auth**: Public (`x-api-key`)
- **Response (`200 OK`)**:
```json
{
  "success": true,
  "brands": [
    {
      "id": "brand-1",
      "name": "Apple",
      "slug": "apple",
      "logoUrl": "/uploads/brands/apple.png",
      "accentColor": "#111827"
    },
    {
      "id": "brand-2",
      "name": "Samsung",
      "slug": "samsung",
      "logoUrl": "/uploads/brands/samsung.png",
      "accentColor": "#1428A0"
    }
  ]
}
```

---

## 4. Grocery Home, Hero Carousel, Promo Banners, Bottom 3 Banners & Brand Carousel

- **Method & Endpoint**: `GET /grocery/home`
- **Auth**: Public (`x-api-key`)
- **Response (`200 OK`)**:
```json
{
  "success": true,
  "data": {
    "banner": {
      "title": "Fresh Daily Groceries",
      "images": [
        {
          "id": "groc-hero-1",
          "imageUrl": "/uploads/banners/groc-hero-1.jpg",
          "link": "/products?mode=grocery"
        },
        {
          "id": "groc-hero-2",
          "imageUrl": "/uploads/banners/groc-hero-2.jpg",
          "link": "/products?mode=grocery&promo=fresh"
        }
      ]
    },
    "promoBanners": [
      {
        "id": "groc-promo-1",
        "title": "Unilever Brand Week",
        "imageUrl": "/uploads/banners/unilever-week.jpg",
        "link": "/products?brand=unilever"
      },
      {
        "id": "groc-promo-2",
        "title": "Fresh Produce Savings",
        "imageUrl": "/uploads/banners/fresh-produce.jpg",
        "link": "/products?category=vegetables"
      }
    ],
    "bottomShowcase": [
      {
        "id": "groc-show-1",
        "title": "Daily Essentials",
        "titleBn": "দৈনন্দিন বাজার",
        "subtitle": "Save up to 25%",
        "imageUrl": "/uploads/showcase/groc-1.jpg",
        "targetCategory": "grocery"
      },
      {
        "id": "groc-show-2",
        "title": "Beverages & Snacks",
        "titleBn": "স্ন্যাকস ও পানীয়",
        "subtitle": "Buy 1 Get 1",
        "imageUrl": "/uploads/showcase/groc-2.jpg",
        "targetCategory": "grocery"
      },
      {
        "id": "groc-show-3",
        "title": "Household & Cleaning",
        "titleBn": "পরিচ্ছন্নতা সামগ্রী",
        "subtitle": "Mega Combo",
        "imageUrl": "/uploads/showcase/groc-3.jpg",
        "targetCategory": "grocery"
      }
    ],
    "brands": [
      {
        "id": "groc-brand-1",
        "name": "ACI",
        "slug": "aci",
        "logoUrl": "/uploads/brands/aci.png",
        "accentColor": "#008751"
      },
      {
        "id": "groc-brand-2",
        "name": "Unilever",
        "slug": "unilever",
        "logoUrl": "/uploads/brands/unilever.png",
        "accentColor": "#1F36C7"
      }
    ]
  }
}
```

---

## 5. Pharmacy Home, Hero Carousel, Prescription Banner, Bottom 3 Banners & Brand Carousel

- **Method & Endpoint**: `GET /pharmacy/home`
- **Auth**: Public (`x-api-key`)
- **Response (`200 OK`)**:
```json
{
  "success": true,
  "data": {
    "banner": {
      "title": "Trusted Online Pharmacy",
      "images": [
        {
          "id": "pharm-hero-1",
          "imageUrl": "/uploads/banners/pharm-hero-1.jpg",
          "link": "/products?mode=pharmacy"
        },
        {
          "id": "pharm-hero-2",
          "imageUrl": "/uploads/banners/pharm-hero-2.jpg",
          "link": "/products?mode=pharmacy&category=devices"
        }
      ]
    },
    "prescriptionBanner": {
      "isActive": true,
      "title": "Upload Your Prescription",
      "titleBn": "আপনার প্রেসক্রিপশন আপলোড করুন",
      "subtitle": "Verified pharmacist will prepare your medicines",
      "imageUrl": "/uploads/banners/prescription-banner.jpg"
    },
    "promoBanners": [
      {
        "id": "pharm-promo-1",
        "title": "Diabetes & Cardiac Care",
        "imageUrl": "/uploads/banners/pharm-promo-1.jpg"
      }
    ],
    "bottomShowcase": [
      {
        "id": "pharm-show-1",
        "title": "Mother & Baby Care",
        "titleBn": "মা ও শিশু কেয়ার",
        "subtitle": "100% Authentic",
        "imageUrl": "/uploads/showcase/pharm-1.jpg",
        "targetCategory": "pharmacy"
      },
      {
        "id": "pharm-show-2",
        "title": "Medical Devices",
        "titleBn": "মেডিকেল ডিভাইস",
        "subtitle": "BP, Glucometer & More",
        "imageUrl": "/uploads/showcase/pharm-2.jpg",
        "targetCategory": "pharmacy"
      },
      {
        "id": "pharm-show-3",
        "title": "Vitamins & Supplements",
        "titleBn": "ভিটামিন ও সাপ্লিমেন্ট",
        "subtitle": "Daily Immunity",
        "imageUrl": "/uploads/showcase/pharm-3.jpg",
        "targetCategory": "pharmacy"
      }
    ],
    "brands": [
      {
        "id": "pharm-brand-1",
        "name": "Square",
        "slug": "square",
        "logoUrl": "/uploads/brands/square.png",
        "accentColor": "#006B68"
      },
      {
        "id": "pharm-brand-2",
        "name": "Beximco",
        "slug": "beximco",
        "logoUrl": "/uploads/brands/beximco.png",
        "accentColor": "#009689"
      },
      {
        "id": "pharm-brand-3",
        "name": "Incepta",
        "slug": "incepta",
        "logoUrl": "/uploads/brands/incepta.png",
        "accentColor": "#0F766E"
      }
    ]
  }
}
```

---

## 6. Food Pre-Order & Checkout Delivery Receive Time

### 6.1 Food Home Pre-Order Platters
- **Method & Endpoint**: `GET /food/home`
- **Key Array**: `preorderDishes[]`
```json
{
  "preorderDishes": [
    {
      "id": "preorder-1",
      "name": "Traditional Pitha & Sweets Celebration Box",
      "nameBn": "ঐতিহ্যবাহী পিঠা ও মিষ্টি বক্স",
      "category": "Pre-Order Platters",
      "price": 1250,
      "originalPrice": 1500,
      "rating": 4.9,
      "reviewsCount": 140,
      "imageUrl": "/uploads/food/pitha-box.jpg",
      "discountBadge": "17% OFF",
      "prepTime": "24h Advance",
      "isPreOrder": true
    }
  ]
}
```

### 6.2 Order Create (Food Delivery Time & Pre-Order Full Advance Payment)
- **Method & Endpoint**: `POST /orders`
- **Auth**: Bearer Token (`Authorization: Bearer <token>`)
- **Request Body**:
```json
{
  "orderId": "ORD-1796028333",
  "items": [
    {
      "itemId": "preorder-1",
      "id": "preorder-1",
      "productId": "preorder-1",
      "name": "Traditional Pitha & Sweets Celebration Box",
      "price": 1250,
      "unitPrice": 1250,
      "quantity": 1,
      "imageUrl": "/uploads/food/pitha-box.jpg",
      "isPreOrder": true
    }
  ],
  "customer": {
    "name": "Customer Name",
    "email": "user@example.com",
    "phone": "01700000000"
  },
  "deliveryAddress": {
    "recipientName": "Customer Name",
    "phone": "01700000000",
    "addressLine": "House 12, Road 5, Dhanmondi, Dhaka",
    "city": "Dhaka",
    "district": null
  },
  "paymentMethod": "BKASH",
  "subtotal": 1250,
  "deliveryCharge": 45,
  "discount": 0,
  "total": 1295,
  "deliveryTime": "7:00 PM - 8:00 PM",
  "notes": "[Delivery Time: 7:00 PM - 8:00 PM]"
}
```
- **Backend Validation Rules**:
  1. **Delivery Time**: For Food Delivery orders, save `deliveryTime` (or parse `[Delivery Time: ...]` from `notes`) on the order record so admins and riders can view the requested delivery time.
  2. **Pre-Order No COD**: If any item in `items[]` has `isPreOrder: true`, reject `paymentMethod === "COD"` with `400 Bad Request`. Only full advance online payment methods (`BKASH`, `NAGAD`, `CARD`, `SSLCOMMERZ`) are allowed.

---

## 7. Database Requirements

### 7.1 `app_configs` (or `settings`)
| Column / Field | Type | Notes |
|---|---|---|
| `id` | `UUID / INT` | Primary Key |
| `default_category` | `ENUM('ecommerce','grocery','food','pharmacy','services')` | Default: `'ecommerce'` |
| `category_order` | `JSON / STRING[]` | `["ecommerce","grocery","food","pharmacy","services"]` |
| `updated_at` | `TIMESTAMP` | Auto-updated |

### 7.2 `popup_banners`
| Column / Field | Type | Notes |
|---|---|---|
| `id` | `UUID / INT` | Primary Key |
| `is_active` | `BOOLEAN` | `true` = show on app launch |
| `title` / `title_bn` | `VARCHAR(255)` | Optional title |
| `subtitle` | `VARCHAR(255)` | Optional subtitle |
| `image_url` | `TEXT` | Required poster image path/URL |
| `target_category` | `VARCHAR(50)` | Optional category redirect |
| `link` | `VARCHAR(255)` | Optional deep link |

### 7.3 `banners` (Hero, Promo & Bottom 3 Showcase)
| Column / Field | Type | Notes |
|---|---|---|
| `id` | `UUID / INT` | Primary Key |
| `vertical` | `ENUM('ecommerce','grocery','food','pharmacy','services')` | Target page |
| `placement` | `ENUM('hero','promo','bottom_showcase','prescription')` | Where banner renders |
| `title` / `title_bn` | `VARCHAR(255)` | Card/banner title |
| `subtitle` | `VARCHAR(255)` | Optional subtitle |
| `image_url` | `TEXT` | Banner image path/URL |
| `link` | `VARCHAR(255)` | Optional redirect |
| `sort_order` | `INT` | Display order |
| `is_active` | `BOOLEAN` | Active flag |

### 7.4 `brands` (Brand Logo Carousel)
| Column / Field | Type | Notes |
|---|---|---|
| `id` | `UUID / INT` | Primary Key |
| `vertical` | `ENUM('ecommerce','grocery','pharmacy')` | Target page |
| `name` | `VARCHAR(120)` | Brand name |
| `slug` | `VARCHAR(120)` | URL-safe slug |
| `logo_url` | `TEXT` | Brand logo image path/URL |
| `accent_color` | `VARCHAR(20)` | Hex color (e.g. `#009689`) |
| `is_active` | `BOOLEAN` | Active flag |

### 7.5 `orders` & `order_items` (Additions for Food Time & Pre-Order)
| Table | Column / Field | Type | Notes |
|---|---|---|---|
| `orders` | `delivery_time` | `VARCHAR(100)` (nullable) | Customer selected slot (e.g. `'7:00 PM - 8:00 PM'`) |
| `orders` | `has_pre_order` | `BOOLEAN` | `true` if any item has `is_pre_order = true` |
| `order_items` | `is_pre_order` | `BOOLEAN` | Default `false`; blocks `COD` when `true` |
