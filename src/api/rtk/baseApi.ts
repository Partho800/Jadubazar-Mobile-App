/**
 * RTK Query Base API Slice
 * Uses native fetchBaseQuery with automated environment base URL resolution
 * and injection of x-api-secret and Bearer JWT headers.
 */

import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { API_BASE_URL, API_SECRET_KEY } from '../config';
import { storage } from '../../storage/storage';

const rawBaseUrl = (
  API_BASE_URL ||
  process.env.EXPO_PUBLIC_API_BASE_URL ||
  process.env.NEXT_PUBLIC_BACKEND_URL ||
  process.env.BACKEND_URL ||
  ''
).replace(/\/+$/, '');

// Mount baseUrl dynamically to /api/ecommerce or /api/ecommerce-app
const API_ROOT =
  rawBaseUrl.endsWith('/api/ecommerce') || rawBaseUrl.endsWith('/api/ecommerce-app')
    ? rawBaseUrl
    : `${rawBaseUrl}/api/ecommerce`;

export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery: fetchBaseQuery({
    baseUrl: API_ROOT,
    prepareHeaders: async (headers) => {
      // 1. Mandatory backend security header
      const secret =
        API_SECRET_KEY ||
        process.env.EXPO_PUBLIC_API_SECRET ||
        process.env.API_SECRET_KEY;
      if (secret) {
        headers.set('x-api-secret', secret);
      }

      // 2. Customer Bearer JWT Token
      const token = await storage.getItem('auth_token');
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }

      headers.set('Accept', 'application/json');
      return headers;
    },
  }),
  tagTypes: [
    'User',
    'Addresses',
    'RetailHome',
    'RetailProducts',
    'FoodHome',
    'FoodRestaurants',
    'FoodDishes',
    'PharmacyHome',
    'PharmacyProducts',
    'Prescriptions',
    'GroceryHome',
    'GroceryProducts',
    'Services',
    'ServicesHome',
    'ServiceSlots',
    'Offers',
    'Cart',
    'Orders',
    'Notifications',
    'Reviews',
    'Wishlist',
    'Payments',
    'Support',
  ],
  endpoints: () => ({}),
});
