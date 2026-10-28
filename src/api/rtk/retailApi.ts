/**
 * Retail Storefront RTK Query Endpoints
 */

import { baseApi } from './baseApi';
import { API_ENDPOINTS } from '../endpoints';
import {
  RetailHomeResponse,
  RetailProductsResponse,
  RetailProductDetailResponse,
  RetailCategoriesResponse,
  RetailBrandsResponse,
  RetailProductFilter,
  retailService,
  mapRetailProduct,
  mapRetailCategory,
} from '../services/retail.service';

export const retailApi = baseApi.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    getRetailHome: builder.query<RetailHomeResponse, void>({
      queryFn: async () => {
        try {
          const homeData = await retailService.getHome();
          return { data: homeData };
        } catch (error: any) {
          return { error: { status: 'CUSTOM_ERROR', error: error?.message || 'Failed to load retail home feed' } };
        }
      },
      providesTags: ['RetailHome'],
    }),

    getRetailMegamenu: builder.query<any[], void>({
      query: () => ({
        url: API_ENDPOINTS.CATALOG.RETAIL.MEGAMENU,
        method: 'GET',
      }),
      transformResponse: (res: any) => {
        return Array.isArray(res?.megaMenu)
          ? res.megaMenu
          : Array.isArray(res?.data?.megaMenu)
          ? res.data.megaMenu
          : [];
      },
    }),

    getRetailProducts: builder.query<RetailProductsResponse, RetailProductFilter | void>({
      query: (filter = {}) => {
        const params = new URLSearchParams();
        if (filter?.page) params.append('page', String(filter.page));
        if (filter?.limit) params.append('limit', String(filter.limit));
        if (filter?.category) params.append('category', filter.category);
        if (filter?.brand) params.append('brand', filter.brand);
        if (filter?.search) params.append('search', filter.search);
        if (filter?.minPrice !== undefined) params.append('minPrice', String(filter.minPrice));
        if (filter?.maxPrice !== undefined) params.append('maxPrice', String(filter.maxPrice));
        if (filter?.sortBy) params.append('sortBy', filter.sortBy);
        if (filter?.inStock !== undefined) params.append('inStock', String(filter.inStock));

        const qs = params.toString();
        return {
          url: qs ? `${API_ENDPOINTS.CATALOG.RETAIL.PRODUCTS}?${qs}` : API_ENDPOINTS.CATALOG.RETAIL.PRODUCTS,
          method: 'GET',
        };
      },
      transformResponse: (data: any, meta, arg) => {
        const fetched = Array.isArray(data?.products)
          ? data.products
          : Array.isArray(data?.data)
          ? data.data
          : [];
        return {
          success: true,
          products: fetched.map(mapRetailProduct),
          pagination: data?.pagination || {
            page: (arg as RetailProductFilter)?.page || 1,
            limit: (arg as RetailProductFilter)?.limit || 20,
            total: fetched.length,
            totalPages: 1,
          },
        };
      },
      providesTags: ['RetailProducts'],
    }),

    getRetailProductDetail: builder.query<RetailProductDetailResponse, string>({
      query: (slug) => ({
        url: API_ENDPOINTS.CATALOG.RETAIL.PRODUCT_DETAIL(encodeURIComponent(slug.trim())),
        method: 'GET',
      }),
      transformResponse: (data: any) => {
        return {
          ...data,
          product: data?.product ? mapRetailProduct(data.product) : undefined,
          relatedProducts: Array.isArray(data?.relatedProducts)
            ? data.relatedProducts.map(mapRetailProduct)
            : [],
        };
      },
    }),

    getRetailCategories: builder.query<RetailCategoriesResponse, void>({
      query: () => ({
        url: API_ENDPOINTS.CATALOG.RETAIL.CATEGORIES,
        method: 'GET',
      }),
      transformResponse: (data: any) => {
        const cats = Array.isArray(data?.categories)
          ? data.categories
          : Array.isArray(data?.data)
          ? data.data
          : [];
        return {
          success: true,
          categories: cats.map((c: any, i: number) => mapRetailCategory(c, i)),
        };
      },
    }),

    getRetailBrands: builder.query<RetailBrandsResponse, void>({
      query: () => ({
        url: API_ENDPOINTS.CATALOG.RETAIL.BRANDS,
        method: 'GET',
      }),
      transformResponse: (data: any) => {
        const brands = Array.isArray(data?.brands)
          ? data.brands
          : Array.isArray(data?.data)
          ? data.data
          : [];
        return { success: true, brands };
      },
    }),

    getFlashDeals: builder.query<any[], { page?: number; limit?: number } | void>({
      query: (arg) => {
        const p = arg?.page || 1;
        const l = arg?.limit || 20;
        return {
          url: `${API_ENDPOINTS.CATALOG.RETAIL.FLASH_DEALS}?page=${p}&limit=${l}`,
          method: 'GET',
        };
      },
      transformResponse: (data: any) => {
        const items = Array.isArray(data?.flashDeals)
          ? data.flashDeals
          : Array.isArray(data?.products)
          ? data.products
          : Array.isArray(data?.data)
          ? data.data
          : [];
        return items.map(mapRetailProduct);
      },
    }),

    getBestSellers: builder.query<any[], { page?: number; limit?: number } | void>({
      query: (arg) => {
        const p = arg?.page || 1;
        const l = arg?.limit || 20;
        return {
          url: `${API_ENDPOINTS.CATALOG.RETAIL.BEST_SELLERS}?page=${p}&limit=${l}`,
          method: 'GET',
        };
      },
      transformResponse: (data: any) => {
        const items = Array.isArray(data?.bestSellers)
          ? data.bestSellers
          : Array.isArray(data?.products)
          ? data.products
          : Array.isArray(data?.data)
          ? data.data
          : [];
        return items.map(mapRetailProduct);
      },
    }),

    getNewArrivals: builder.query<any[], { page?: number; limit?: number } | void>({
      query: (arg) => {
        const p = arg?.page || 1;
        const l = arg?.limit || 20;
        return {
          url: `${API_ENDPOINTS.CATALOG.RETAIL.NEW_ARRIVALS}?page=${p}&limit=${l}`,
          method: 'GET',
        };
      },
      transformResponse: (data: any) => {
        const items = Array.isArray(data?.newArrivals)
          ? data.newArrivals
          : Array.isArray(data?.products)
          ? data.products
          : Array.isArray(data?.data)
          ? data.data
          : [];
        return items.map(mapRetailProduct);
      },
    }),
  }),
});

export const {
  useGetRetailHomeQuery,
  useGetRetailMegamenuQuery,
  useGetRetailProductsQuery,
  useGetRetailProductDetailQuery,
  useGetRetailCategoriesQuery,
  useGetRetailBrandsQuery,
  useGetFlashDealsQuery,
  useGetBestSellersQuery,
  useGetNewArrivalsQuery,
} = retailApi;
