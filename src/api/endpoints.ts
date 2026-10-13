/**
 * Centralized API Endpoint Registry
 * All endpoints are relative paths resolved against the .env API_BASE_URL.
 */

export const API_ENDPOINTS = {
  // System Health
  CONNECTION: '/connection',

  // Authentication & Customer Session
  AUTH: {
    LOGIN: '/auth/login',
    REGISTER: '/auth/registration',
    ME: '/auth/me',
    LOGOUT: '/auth/logout',
    CHANGE_PASSWORD: '/auth/change-password',
    FORGOT_PASSWORD: '/auth/forgetpassword',
    RESET_PASSWORD: '/auth/resetpassword',
  },

  // Customer Addresses
  ADDRESSES: {
    BASE: '/client/addresses',
    BY_ID: (id: string) => `/client/addresses/${id}`,
    SET_DEFAULT: (id: string) => `/client/addresses/${id}/default`,
  },

  // Customer Wishlist (GET, POST, DELETE /api/ecommerce/client/wishlist)
  WISHLIST: {
    BASE: '/client/wishlist',
    BY_ID: (id: string | number) => `/client/wishlist/${id}`,
  },

  // Offers & Promotions
  OFFERS: '/offers',

  // Global Unified Search: (GET /api/ecommerce/search)
  SEARCH: {
    BASE: '/search',
    QUERY: (query: string, vertical?: string) => {
      const q = encodeURIComponent(query.trim());
      const v = vertical ? `&vertical=${encodeURIComponent(vertical)}` : '';
      return `/search?q=${q}&search=${q}&query=${q}${v}`;
    },
  },

  // File & Image Upload (POST /api/ecommerce/upload - Multipart form-data)
  UPLOAD: '/upload',

  // Payment Gateway (POST /api/ecommerce/payments/initiate & callback)
  PAYMENTS: {
    INITIATE: '/payments/initiate',
    CALLBACK: '/payments/callback',
    STATUS: (transactionId: string) => `/payments/status/${transactionId}`,
  },

  // Cart & Promotions
  CART: {
    VALIDATE: '/cart/validate',
    VALIDATE_COUPON: '/coupons/validate',
  },

  // Customer Reviews & Ratings (Products & Restaurants)
  REVIEWS: {
    BASE: '/reviews',
    BY_PRODUCT: (id: string | number) => `/reviews?product_id=${encodeURIComponent(String(id))}`,
    BY_RESTAURANT: (id: string | number) => `/reviews?restaurant_id=${encodeURIComponent(String(id))}`,
  },

  // Orders, Checkout & Rider Live Management
  ORDERS: {
    BASE: '/orders',
    BY_ID: (id: string) => `/orders/${id}`,
    CANCEL: (id: string) => `/orders/${id}/cancel`,
    RIDER: (id: string) => `/orders/${id}/rider`,
    RIDER_CHAT: (id: string) => `/orders/${id}/rider/chat`,
    RIDER_CALL: (id: string) => `/orders/${id}/rider/call`,
  },

  // 5 Storefront Verticals
  CATALOG: {
    RETAIL: {
      HOME: '/retail/home',
      MEGAMENU: '/retail/megamenu',
      PRODUCTS: '/retail/products',
      PRODUCT_DETAIL: (slug: string) => `/retail/products/${slug}`,
      CATEGORIES: '/retail/categories',
      BRANDS: '/retail/brands',
      FLASH_DEALS: '/retail/products/flash-deals',
      BEST_SELLERS: '/retail/products/best-sellers',
      NEW_ARRIVALS: '/retail/products/new-arrivals',
    },
    GROCERY: {
      HOME: '/grocery/home',
      PRODUCTS: '/grocery/products',
      CATEGORIES: '/grocery/categories',
    },
    FOOD: {
      HOME: '/food/home',
      RESTAURANTS: '/food/restaurants',
      RESTAURANT_DETAIL: (slug: string) => `/food/restaurants/${slug}`,
      DISHES: '/food/dishes',
      CATEGORIES: '/food/categories',
    },
    PHARMACY: {
      HOME: '/pharmacy/home',
      PRODUCTS: '/pharmacy/products',
      GENERICS: '/pharmacy/generics',
      GROUPS: '/pharmacy/groups',
      PRESCRIPTIONS: '/pharmacy/prescriptions',
    },
    SERVICES: {
      HOME: '/services/home',
      SERVICES: '/services/services',
      SLOTS: '/services/slots',
      BOOK: '/services/book',
    },
  },
} as const;
