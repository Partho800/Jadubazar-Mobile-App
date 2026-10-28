/**
 * Grocery Vertical RTK Query Endpoints
 */

import { baseApi } from './baseApi';
import { API_ENDPOINTS } from '../endpoints';

export interface GroceryHomeResponse {
  banner?: any;
  freshDeals?: any[];
  categories?: any[];
  freshProduce?: any[];
  staples?: any[];
  dairyBakery?: any[];
  meatFish?: any[];
  snacksBeverages?: any[];
  cleaning?: any[];
  promoBanners?: any[];
  [key: string]: any;
}

export interface GroceryProductFilter {
  page?: number;
  limit?: number;
  category?: string;
  search?: string;
}

export const groceryApi = baseApi.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    getGroceryHome: builder.query<GroceryHomeResponse, void>({
      query: () => ({
        url: API_ENDPOINTS.CATALOG.GROCERY.HOME,
        method: 'GET',
      }),
      transformResponse: (res: any) => {
        if (!res) return {};
        if (res.data && (res.banner || res.categories || res.freshDeals || res.freshProduce)) {
          return { ...res.data, ...res };
        }
        return res.data || res || {};
      },
      providesTags: ['GroceryHome'],
    }),

    getGroceryProducts: builder.query<any[], GroceryProductFilter | void>({
      query: (filter) => {
        const queryParts: string[] = [];
        if (filter?.page) queryParts.push(`page=${filter.page}`);
        if (filter?.limit) queryParts.push(`limit=${filter?.limit || 50}`);
        if (filter?.category) queryParts.push(`category=${encodeURIComponent(filter.category)}`);
        if (filter?.search) queryParts.push(`search=${encodeURIComponent(filter.search)}`);
        const qs = queryParts.length > 0 ? `?${queryParts.join('&')}` : '';
        return {
          url: `${API_ENDPOINTS.CATALOG.GROCERY.PRODUCTS}${qs}`,
          method: 'GET',
        };
      },
      transformResponse: (res: any) => {
        return Array.isArray(res?.products)
          ? res.products
          : Array.isArray(res?.data)
          ? res.data
          : Array.isArray(res)
          ? res
          : [];
      },
      providesTags: ['GroceryProducts'],
    }),

    getGroceryCategories: builder.query<any[], void>({
      query: () => ({
        url: API_ENDPOINTS.CATALOG.GROCERY.CATEGORIES,
        method: 'GET',
      }),
      transformResponse: (res: any) => {
        return Array.isArray(res?.categories)
          ? res.categories
          : Array.isArray(res)
          ? res
          : [];
      },
    }),
  }),
});

export const {
  useGetGroceryHomeQuery,
  useGetGroceryProductsQuery,
  useGetGroceryCategoriesQuery,
} = groceryApi;
