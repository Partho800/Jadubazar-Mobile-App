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
    GOOGLE: '/auth/google',
    GOOGLE_VERIFY_PHONE: '/auth/google/verify-phone',
    ME: '/auth/me',
    LOGOUT: '/auth/logout',
    CHANGE_PASSWORD: '/auth/change-password',
    DELETE_ACCOUNT: '/auth/delete-account',
    FORGOT_PASSWORD: '/auth/forgetpassword',
    RESET_PASSWORD: '/auth/resetpassword',
    OTP_SEND: '/auth/otp/send',
    OTP_VERIFY: '/auth/otp/verify',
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
  POPUP_BANNER: '/popup',

  // Storefront Navigation & Post-Login Landing
  STOREFRONT: {
    LANDING: '/storefront/landing',
  },
  NAVIGATION: {
    LANDING: '/navigation/landing',
    HEADER: '/navigation/header',
  },
  MOBILE: {
    HERO_IMAGE: (vertical: 'retail' | 'grocery' | 'food' | 'pharmacy' | 'services') =>
      `/mobile/${vertical}/hero-image`,
    SECTIONS: (vertical: 'retail' | 'grocery' | 'food' | 'pharmacy' | 'services') =>
      `/mobile/${vertical}/sections`,
    SECTION_BANNER: (
      vertical: 'retail' | 'grocery' | 'food' | 'pharmacy' | 'services',
      section: string
    ) => `/mobile/${vertical}/sections/${section}/banner`,
  },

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

  // Payment Gateway
  PAYMENTS: {
    METHODS: '/payment/methods',
    INIT: '/payment/init',
    INITIATE: '/payment/init',
    CALLBACK: '/payment/callback',
    STATUS: (orderId: string) => `/payment/status/${orderId}`,
  },

  // Push Notifications
  NOTIFICATIONS: {
    BASE: '/notifications',
    TOKEN: '/notifications/token',
  },

  // Pharmacy Prescriptions & Status Tracking (GET, POST /api/ecommerce/prescriptions)
  PRESCRIPTIONS: {
    BASE: '/prescriptions',
    BY_ID: (id: string) => `/prescriptions/${id}`,
  },

  // Assigned Delivery Riders & Fleet
  RIDERS: {
    BASE: '/riders',
    LOCATION: (orderId?: string) =>
      orderId ? `/riders/location?orderId=${encodeURIComponent(orderId)}` : '/riders/location',
  },

  // Cart & Promotions
  CART: {
    VALIDATE: '/cart/validate',
    COUPONS: '/coupons',
    VALIDATE_COUPON: '/coupons/validate',
  },

  // Customer Reviews & Ratings (Products & Restaurants)
  REVIEWS: {
    BASE: '/reviews',
    BY_PRODUCT: (id: string | number) => `/reviews?productId=${encodeURIComponent(String(id))}`,
    BY_RESTAURANT: (id: string | number) => `/reviews?restaurant_id=${encodeURIComponent(String(id))}`,
  },

  // Orders, Checkout & Rider Live Management
  ORDERS: {
    BASE: '/orders',
    BY_ID: (id: string) => `/orders/${id}`,
    CANCEL: (id: string) => `/orders/${id}/cancel`,
    CANCEL_REQUEST: (id: string) => `/orders/${id}/cancel`,
    GENERATE_QR: (id: string) => `/orders/${id}/generate-qr`,
    INVOICE: (id: string, format: 'json' | 'html' | 'pdf' = 'json') => `/orders/${id}/invoice?format=${format}`,
    RIDER: (id: string) => `/orders/${id}/rider`,
    RIDER_CHAT: (id: string) => `/orders/${id}/rider/chat`,
    RIDER_CHAT_READ: (id: string) => `/orders/${id}/rider/chat/read`,
    RIDER_CALL: (id: string) => `/orders/${id}/rider/call`,
    TRACKING: (id: string) => `/orders/${id}/tracking`,
  },

  // 24/7 Live Customer Support Chat
  SUPPORT: {
    CHAT: '/support/chat',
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
      PRESCRIPTIONS: '/prescriptions',
    },
    SERVICES: {
      HOME: '/services/home',
      SERVICES: '/services/services',
      SLOTS: '/services/slots',
      BOOK: '/services/book',
    },
  },
} as const;
