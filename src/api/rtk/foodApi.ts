/**
 * Food Delivery Vertical RTK Query Endpoints
 */

import { baseApi } from './baseApi';
import { API_ENDPOINTS } from '../endpoints';
import {
  FoodRestaurant,
  FoodDish,
  FoodCategory,
  FoodPageFeed,
  foodService,
} from '../services/food.service';

export const foodApi = baseApi.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    getFoodHome: builder.query<any, void>({
      query: () => ({
        url: API_ENDPOINTS.CATALOG.FOOD.HOME,
        method: 'GET',
      }),
      providesTags: ['FoodHome'],
    }),

    getFoodRestaurants: builder.query<FoodRestaurant[], { page?: number; limit?: number; search?: string } | void>({
      query: (filter) => {
        const queryParts: string[] = [];
        if (filter?.page) queryParts.push(`page=${filter.page}`);
        if (filter?.limit) queryParts.push(`limit=${filter.limit}`);
        if (filter?.search) queryParts.push(`search=${encodeURIComponent(filter.search)}`);
        const qs = queryParts.length > 0 ? `?${queryParts.join('&')}` : '';
        return {
          url: `${API_ENDPOINTS.CATALOG.FOOD.RESTAURANTS}${qs}`,
          method: 'GET',
        };
      },
      transformResponse: (res: any) => {
        const list = res?.restaurants || (Array.isArray(res) ? res : []);
        return list;
      },
      providesTags: ['FoodRestaurants'],
    }),

    getFoodRestaurantDetail: builder.query<any, string>({
      query: (slug) => ({
        url: API_ENDPOINTS.CATALOG.FOOD.RESTAURANT_DETAIL(slug),
        method: 'GET',
      }),
    }),

    getFoodDishes: builder.query<FoodDish[], { page?: number; limit?: number; category?: string; search?: string; restaurantSlug?: string } | void>({
      query: (filter) => {
        const queryParts: string[] = [];
        if (filter?.page) queryParts.push(`page=${filter.page}`);
        if (filter?.limit) queryParts.push(`limit=${filter.limit || 50}`);
        if (filter?.category) queryParts.push(`category=${encodeURIComponent(filter.category)}`);
        if (filter?.search) queryParts.push(`search=${encodeURIComponent(filter.search)}`);
        if (filter?.restaurantSlug) queryParts.push(`restaurant=${encodeURIComponent(filter.restaurantSlug)}`);
        const qs = queryParts.length > 0 ? `?${queryParts.join('&')}` : '';
        return {
          url: `${API_ENDPOINTS.CATALOG.FOOD.DISHES}${qs}`,
          method: 'GET',
        };
      },
      transformResponse: (res: any) => {
        const list = res?.dishes || (Array.isArray(res) ? res : []);
        return list;
      },
      providesTags: ['FoodDishes'],
    }),

    getFoodCategories: builder.query<FoodCategory[], void>({
      query: () => ({
        url: API_ENDPOINTS.CATALOG.FOOD.CATEGORIES,
        method: 'GET',
      }),
      transformResponse: (res: any) => {
        const list = res?.categories || (Array.isArray(res) ? res : []);
        return list;
      },
    }),

    getFoodPageFeed: builder.query<FoodPageFeed, void>({
      queryFn: async () => {
        try {
          const feed = await foodService.getFoodPageFeed();
          return { data: feed };
        } catch (error: any) {
          return { error: { status: 'CUSTOM_ERROR', error: error?.message || 'Failed to load food feed' } };
        }
      },
      providesTags: ['FoodHome'],
    }),
  }),
});

export const {
  useGetFoodHomeQuery,
  useGetFoodRestaurantsQuery,
  useGetFoodRestaurantDetailQuery,
  useGetFoodDishesQuery,
  useGetFoodCategoriesQuery,
  useGetFoodPageFeedQuery,
} = foodApi;
