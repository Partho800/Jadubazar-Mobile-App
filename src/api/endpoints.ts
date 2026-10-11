/**
 * Centralized API Endpoint Registry
 * All endpoints are relative paths resolved against the .env API_BASE_URL.
 */

export const API_ENDPOINTS = {
  // System Health
  CONNECTION: '/api/ecommerce/connection',

  // Authentication & Customer Session
  AUTH: {
    LOGIN: '/api/ecommerce/auth/login',
    REGISTER: '/api/ecommerce/auth/registration',
    ME: '/api/ecommerce/auth/me',
    LOGOUT: '/api/ecommerce/auth/logout',
    CHANGE_PASSWORD: '/api/ecommerce/auth/change-password',
    FORGOT_PASSWORD: '/api/ecommerce/auth/forgetpassword',
    RESET_PASSWORD: '/api/ecommerce/auth/resetpassword',
  },

  // Customer Addresses
  ADDRESSES: {
    BASE: '/api/ecommerce/client/addresses',
    BY_ID: (id: string) => `/api/ecommerce/client/addresses/${id}`,
    SET_DEFAULT: (id: string) => `/api/ecommerce/client/addresses/${id}/default`,
  },

  // Cart & Promotions
  CART: {
    VALIDATE: '/api/ecommerce/cart/validate',
    VALIDATE_COUPON: '/api/ecommerce/coupons/validate',
  },

  // Orders, Checkout & Rider Live Management
  ORDERS: {
    BASE: '/api/ecommerce/orders',
    BY_ID: (id: string) => `/api/ecommerce/orders/${id}`,
    CANCEL: (id: string) => `/api/ecommerce/orders/${id}/cancel`,
    RIDER: (id: string) => `/api/ecommerce/orders/${id}/rider`,
    RIDER_CHAT: (id: string) => `/api/ecommerce/orders/${id}/rider/chat`,
    RIDER_CALL: (id: string) => `/api/ecommerce/orders/${id}/rider/call`,
  },

  // 5 Storefront Verticals
  CATALOG: {
    RETAIL: {
      HOME: '/api/ecommerce/retail/home',
      MEGAMENU: '/api/ecommerce/retail/megamenu',
      PRODUCTS: '/api/ecommerce/retail/products',
      PRODUCT_DETAIL: (slug: string) => `/api/ecommerce/retail/products/${slug}`,
      CATEGORIES: '/api/ecommerce/retail/categories',
      BRANDS: '/api/ecommerce/retail/brands',
      FLASH_DEALS: '/api/ecommerce/retail/products/flash-deals',
      BEST_SELLERS: '/api/ecommerce/retail/products/best-sellers',
      NEW_ARRIVALS: '/api/ecommerce/retail/products/new-arrivals',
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
