/**
 * Catalog Service
 * Unified entry point for all 5 Storefront Verticals:
 * - Retail (Ecommerce)
 * - Grocery
 * - Food Delivery
 * - Pharmacy
 * - Services
 */

import { retailService } from './retail.service';
import { apiRequest } from '../client';
import { API_ENDPOINTS } from '../endpoints';

export const catalogService = {
  // Retail (Ecommerce) Vertical
  retail: retailService,
  getRetailHome: () => retailService.getHome(),
  getRetailProducts: (filter?: any) => retailService.getProducts(filter),
  getRetailProductDetail: (slug: string) => retailService.getProductDetail(slug),
  getRetailCategories: () => retailService.getCategories(),
  getRetailBrands: () => retailService.getBrands(),

  // Grocery Vertical
  getGroceryHome: () =>
    apiRequest(API_ENDPOINTS.CATALOG.GROCERY.HOME, { method: 'GET', requiresAuth: false }),
  getGroceryProducts: () =>
    apiRequest(API_ENDPOINTS.CATALOG.GROCERY.PRODUCTS, { method: 'GET', requiresAuth: false }),
  getGroceryCategories: () =>
    apiRequest(API_ENDPOINTS.CATALOG.GROCERY.CATEGORIES, { method: 'GET', requiresAuth: false }),

  // Food Delivery Vertical
  getFoodRestaurants: () =>
    apiRequest(API_ENDPOINTS.CATALOG.FOOD.RESTAURANTS, { method: 'GET', requiresAuth: false }),
  getFoodRestaurantDetail: (slug: string) =>
    apiRequest(API_ENDPOINTS.CATALOG.FOOD.RESTAURANT_DETAIL(slug), { method: 'GET', requiresAuth: false }),
  getFoodDishes: () =>
    apiRequest(API_ENDPOINTS.CATALOG.FOOD.DISHES, { method: 'GET', requiresAuth: false }),
  getFoodCategories: () =>
    apiRequest(API_ENDPOINTS.CATALOG.FOOD.CATEGORIES, { method: 'GET', requiresAuth: false }),

  // Pharmacy Vertical
  getPharmacyProducts: () =>
    apiRequest(API_ENDPOINTS.CATALOG.PHARMACY.PRODUCTS, { method: 'GET', requiresAuth: false }),
  getPharmacyGenerics: () =>
    apiRequest(API_ENDPOINTS.CATALOG.PHARMACY.GENERICS, { method: 'GET', requiresAuth: false }),
  getPharmacyGroups: () =>
    apiRequest(API_ENDPOINTS.CATALOG.PHARMACY.GROUPS, { method: 'GET', requiresAuth: false }),

  // Services Vertical
  getServicesCatalog: () =>
    apiRequest(API_ENDPOINTS.CATALOG.SERVICES.SERVICES, { method: 'GET', requiresAuth: false }),
  getServiceSlots: () =>
    apiRequest(API_ENDPOINTS.CATALOG.SERVICES.SLOTS, { method: 'GET', requiresAuth: false }),
};

export { retailService };
