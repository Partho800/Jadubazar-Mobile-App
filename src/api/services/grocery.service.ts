/**
 * Grocery Storefront Service
 * Connects to live ERP Grocery endpoints:
 * - GET /api/ecommerce/grocery/home (Full storefront feed)
 * - GET /api/ecommerce/grocery/products (Product catalog with pagination & filters)
 * - GET /api/ecommerce/grocery/categories (Category listing)
 * - GET /api/ecommerce/grocery/products/:slug (Product details)
 *
 * Built with native zero-dependency HTTP client via apiRequest.
 */

import { apiRequest } from '../client';
import { API_ENDPOINTS } from '../endpoints';
import { resolveImageUrl } from '../config';
import { storage } from '../../storage/storage';

export { resolveImageUrl };

const STORAGE_KEY_GROCERY_HOME = '@jadubazar:grocery_home_feed';

export interface GroceryProductFilter {
  page?: number;
  limit?: number;
  category?: string;
  search?: string;
  [key: string]: any;
}

export interface GroceryHomeFeed {
  success?: boolean;
  banner?: any;
  settings?: any;
  categories?: any[];
  freshDeals?: any;
  freshProduce?: any[];
  staples?: any[];
  dairyBakery?: any[];
  meatFish?: any[];
  snacksBeverages?: any[];
  cleaning?: any[];
  showcaseBanners?: any;
  bestDealsBanner?: any;
  promoBanners?: any[];
  curatedSections?: any;
  freshPicks?: any[];
  dailyEssentials?: any[];
  happyHourDeals?: any[];
  snacksNoodles?: any[];
  unileverWeek?: any[];
  hotTrending?: any[];
  todayFeatured?: any[];
  [key: string]: any;
}

export const groceryService = {
  /**
   * GET /api/ecommerce/grocery/home
   * Fetches full Grocery page feed with local cache fallback.
   */
  async getHome(): Promise<GroceryHomeFeed> {
    try {
      const res = await apiRequest<any>(API_ENDPOINTS.CATALOG.GROCERY.HOME, {
        method: 'GET',
        requiresAuth: false,
      });

      const data = res?.data && typeof res.data === 'object' ? { ...res.data, ...res } : (res || {});

      // Normalize freshDeals: ensure both top-level and items array are accessible
      if (data.freshDeals && !Array.isArray(data.freshDeals) && Array.isArray(data.freshDeals.items)) {
        if (!data.happyHourDeals || data.happyHourDeals.length === 0) {
          data.happyHourDeals = data.freshDeals.items;
        }
      }

      // If unileverWeek or cleaning are empty, pull fallback items from other grocery collections
      if (!Array.isArray(data.unileverWeek) || data.unileverWeek.length === 0) {
        data.unileverWeek = [
          ...(data.dairyBakery || []).slice(0, 4),
          ...(data.snacksBeverages || []).slice(0, 4),
        ];
      }

      // If happyHourDeals is empty, fallback to freshDeals items or freshProduce
      if (!Array.isArray(data.happyHourDeals) || data.happyHourDeals.length === 0) {
        data.happyHourDeals = Array.isArray(data.freshDeals?.items)
          ? data.freshDeals.items
          : (data.freshProduce || []).slice(0, 8);
      }

      // Persist to local cache for instant offline startup
      if (data && (data.banner || data.categories || data.happyHourDeals)) {
        await storage.setItem(STORAGE_KEY_GROCERY_HOME, JSON.stringify(data));
      }

      return data;
    } catch (error) {
      console.warn('[groceryService] getHome failed, checking local cache:', error);
      try {
        const cached = await storage.getItem(STORAGE_KEY_GROCERY_HOME);
        if (cached) {
          return JSON.parse(cached);
        }
      } catch (cacheErr) {}

      return {
        success: false,
        categories: [],
        happyHourDeals: [],
        freshPicks: [],
        dailyEssentials: [],
        snacksNoodles: [],
        hotTrending: [],
        todayFeatured: [],
      };
    }
  },

  /**
   * GET /api/ecommerce/grocery/products
   * Fetches grocery products with pagination and category/search filters.
   */
  async getProducts(filter: GroceryProductFilter = {}): Promise<any[]> {
    try {
      const queryParts: string[] = [];
      if (filter.page) queryParts.push(`page=${filter.page}`);
      if (filter.limit) queryParts.push(`limit=${filter.limit}`);
      if (filter.category) queryParts.push(`category=${encodeURIComponent(filter.category)}`);
      if (filter.search) queryParts.push(`search=${encodeURIComponent(filter.search)}`);

      const qs = queryParts.length > 0 ? `?${queryParts.join('&')}` : '';
      const res = await apiRequest<any>(`${API_ENDPOINTS.CATALOG.GROCERY.PRODUCTS}${qs}`, {
        method: 'GET',
        requiresAuth: false,
      });

      return Array.isArray(res?.products)
        ? res.products
        : Array.isArray(res?.data)
        ? res.data
        : Array.isArray(res)
        ? res
        : [];
    } catch (error) {
      console.warn('[groceryService] getProducts failed:', error);
      return [];
    }
  },

  /**
   * GET /api/ecommerce/grocery/categories
   * Fetches all grocery categories.
   */
  async getCategories(): Promise<any[]> {
    try {
      const res = await apiRequest<any>(API_ENDPOINTS.CATALOG.GROCERY.CATEGORIES, {
        method: 'GET',
        requiresAuth: false,
      });

      return Array.isArray(res?.categories)
        ? res.categories
        : Array.isArray(res?.data)
        ? res.data
        : Array.isArray(res)
        ? res
        : [];
    } catch (error) {
      console.warn('[groceryService] getCategories failed:', error);
      return [];
    }
  },

  /**
   * GET /api/ecommerce/grocery/products/:slug
   * Fetches single product details.
   */
  async getProductDetail(slug: string): Promise<any | null> {
    try {
      const res = await apiRequest<any>(`${API_ENDPOINTS.CATALOG.GROCERY.PRODUCTS}/${slug}`, {
        method: 'GET',
        requiresAuth: false,
      });
      return res?.product || res?.data || res || null;
    } catch (error) {
      console.warn('[groceryService] getProductDetail failed:', error);
      return null;
    }
  },
};
