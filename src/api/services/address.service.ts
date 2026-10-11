/**
 * Customer Address Service
 * Interacts with /api/ecommerce/client/addresses endpoints.
 * All requests require authentication (JWT Bearer Token) and mandatory x-api-secret header.
 */

import { apiRequest } from '../client';
import { API_ENDPOINTS } from '../endpoints';
import { storage } from '../../storage/storage';
import { Ionicons } from '@expo/vector-icons';

export interface AddressItem {
  id: string;
  _id?: string;
  title: string;
  label?: string;
  addressLine: string;
  address?: string;
  isDefault: boolean;
  default?: boolean;
  icon: keyof typeof Ionicons.glyphMap;
  city?: string;
  phone?: string;
  area?: string;
  createdAt?: string;
  updatedAt?: string;
  [key: string]: any;
}

export interface CreateAddressPayload {
  title: string;
  addressLine: string;
  isDefault?: boolean;
  city?: string;
  phone?: string;
  area?: string;
  label?: string;
  address?: string;
}

export interface UpdateAddressPayload {
  title?: string;
  addressLine?: string;
  isDefault?: boolean;
  city?: string;
  phone?: string;
  area?: string;
  label?: string;
  address?: string;
}

const STORAGE_SAVED_ADDRESSES_KEY = 'jadubazar_saved_addresses';

/**
 * Helper to determine an appropriate Ionicons icon based on title/label
 */
function getIconForTitle(title: string): keyof typeof Ionicons.glyphMap {
  const lower = (title || '').toLowerCase();
  if (lower.includes('home') || lower.includes('বাসা') || lower.includes('বাড়ি')) {
    return 'home-outline';
  }
  if (lower.includes('office') || lower.includes('work') || lower.includes('অফিস')) {
    return 'briefcase-outline';
  }
  return 'location-outline';
}

/**
 * Normalizes backend address response to a standardized AddressItem
 */
function normalizeAddress(item: any): AddressItem {
  if (!item || typeof item !== 'object') {
    return {
      id: `addr-${Date.now()}`,
      title: 'Home',
      addressLine: '',
      isDefault: false,
      icon: 'location-outline',
    };
  }

  const id = String(item.id || item._id || item.addressId || `addr-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`);
  const title = String(item.title || item.label || item.tag || 'Home');
  const addressLine = String(
    item.addressLine ||
    item.address ||
    item.fullAddress ||
    item.street ||
    item.details ||
    ''
  );
  const isDefault = Boolean(item.isDefault ?? item.is_default ?? item.default);
  const icon = (item.icon as keyof typeof Ionicons.glyphMap) || getIconForTitle(title);

  return {
    ...item,
    id,
    _id: item._id || id,
    title,
    addressLine,
    isDefault,
    icon,
  };
}

export const addressService = {
  /**
   * GET /api/ecommerce/client/addresses
   * Fetches customer's saved address list.
   * Requires: Bearer Token + x-api-secret
   */
  async getAddresses(): Promise<AddressItem[]> {
    try {
      const response = await apiRequest<any>(API_ENDPOINTS.ADDRESSES.BASE, {
        method: 'GET',
        requiresAuth: true,
      });

      // Extract list from various possible response formats
      const rawList = Array.isArray(response)
        ? response
        : Array.isArray(response?.addresses)
        ? response.addresses
        : Array.isArray(response?.data)
        ? response.data
        : Array.isArray(response?.data?.addresses)
        ? response.data.addresses
        : Array.isArray(response?.list)
        ? response.list
        : Array.isArray(response?.items)
        ? response.items
        : [];

      const normalizedList = rawList.map(normalizeAddress);

      // Save to local storage for offline caching
      await storage.setItem(STORAGE_SAVED_ADDRESSES_KEY, JSON.stringify(normalizedList));

      return normalizedList;
    } catch (error: any) {
      console.warn(
        '[AddressService] Failed to fetch addresses from backend, falling back to local cache:',
        error?.message || error
      );
      // Fallback to local cache if network/API fails
      try {
        const cached = await storage.getItem(STORAGE_SAVED_ADDRESSES_KEY);
        if (cached) {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed)) {
            return parsed.map(normalizeAddress);
          }
        }
      } catch (cacheErr) {
        // ignore cache error
      }
      return [];
    }
  },

  /**
   * POST /api/ecommerce/client/addresses
   * Adds a new address for the authenticated customer.
   * Requires: Bearer Token + x-api-secret
   */
  async addAddress(data: CreateAddressPayload): Promise<AddressItem> {
    const payload = {
      title: data.title,
      label: data.title,
      addressLine: data.addressLine,
      address: data.addressLine,
      isDefault: Boolean(data.isDefault),
      ...(data.city ? { city: data.city } : {}),
      ...(data.phone ? { phone: data.phone } : {}),
      ...(data.area ? { area: data.area } : {}),
    };

    try {
      const response = await apiRequest<any>(API_ENDPOINTS.ADDRESSES.BASE, {
        method: 'POST',
        body: payload,
        requiresAuth: true,
      });

      const rawItem =
        response?.address ||
        response?.data?.address ||
        response?.data ||
        response?.item ||
        response;

      const normalized = normalizeAddress(
        rawItem && typeof rawItem === 'object' && (rawItem.id || rawItem._id || rawItem.title || rawItem.addressLine)
          ? rawItem
          : { ...payload, id: `addr-${Date.now()}` }
      );

      // Update local cache
      try {
        const cached = await storage.getItem(STORAGE_SAVED_ADDRESSES_KEY);
        const currentList: AddressItem[] = cached ? JSON.parse(cached) : [];
        let updatedList = [...currentList];
        if (normalized.isDefault) {
          updatedList = updatedList.map((a) => ({ ...a, isDefault: false }));
        }
        updatedList.push(normalized);
        await storage.setItem(STORAGE_SAVED_ADDRESSES_KEY, JSON.stringify(updatedList));
      } catch (e) {}

      return normalized;
    } catch (error) {
      console.warn('[AddressService] POST /addresses failed, creating locally:', error);
      const localItem: AddressItem = {
        id: `addr-${Date.now()}`,
        title: data.title,
        addressLine: data.addressLine,
        isDefault: Boolean(data.isDefault),
        icon: getIconForTitle(data.title),
      };

      try {
        const cached = await storage.getItem(STORAGE_SAVED_ADDRESSES_KEY);
        const currentList: AddressItem[] = cached ? JSON.parse(cached) : [];
        let updatedList = [...currentList];
        if (localItem.isDefault) {
          updatedList = updatedList.map((a) => ({ ...a, isDefault: false }));
        }
        updatedList.push(localItem);
        await storage.setItem(STORAGE_SAVED_ADDRESSES_KEY, JSON.stringify(updatedList));
      } catch (e) {}

      return localItem;
    }
  },

  /**
   * Alias for addAddress
   */
  async createAddress(data: CreateAddressPayload): Promise<AddressItem> {
    return this.addAddress(data);
  },

  /**
   * PATCH /api/ecommerce/client/addresses/[id]
   * Updates an existing address by id.
   * Requires: Bearer Token + x-api-secret
   */
  async updateAddress(id: string, data: UpdateAddressPayload): Promise<AddressItem> {
    const payload: any = {};
    if (data.title !== undefined) {
      payload.title = data.title;
      payload.label = data.title;
    }
    if (data.addressLine !== undefined) {
      payload.addressLine = data.addressLine;
      payload.address = data.addressLine;
    }
    if (data.isDefault !== undefined) {
      payload.isDefault = Boolean(data.isDefault);
    }
    if (data.city !== undefined) payload.city = data.city;
    if (data.phone !== undefined) payload.phone = data.phone;
    if (data.area !== undefined) payload.area = data.area;

    try {
      const response = await apiRequest<any>(API_ENDPOINTS.ADDRESSES.BY_ID(id), {
        method: 'PATCH',
        body: payload,
        requiresAuth: true,
      });

      const rawItem =
        response?.address ||
        response?.data?.address ||
        response?.data ||
        response?.item ||
        response;

      const normalized = normalizeAddress(
        rawItem && typeof rawItem === 'object' && (rawItem.id || rawItem._id || rawItem.title || rawItem.addressLine)
          ? rawItem
          : { id, ...payload }
      );

      // Update local cache
      try {
        const cached = await storage.getItem(STORAGE_SAVED_ADDRESSES_KEY);
        if (cached) {
          const currentList: AddressItem[] = JSON.parse(cached);
          const updatedList = currentList.map((a) =>
            a.id === id ? { ...a, ...normalized } : normalized.isDefault ? { ...a, isDefault: false } : a
          );
          await storage.setItem(STORAGE_SAVED_ADDRESSES_KEY, JSON.stringify(updatedList));
        }
      } catch (e) {}

      return normalized;
    } catch (error) {
      console.warn('[AddressService] PATCH /addresses/[id] failed, updating locally:', error);
      const fallbackItem: AddressItem = {
        id,
        title: data.title || 'Home',
        addressLine: data.addressLine || '',
        isDefault: Boolean(data.isDefault),
        icon: getIconForTitle(data.title || 'Home'),
      };

      try {
        const cached = await storage.getItem(STORAGE_SAVED_ADDRESSES_KEY);
        if (cached) {
          const currentList: AddressItem[] = JSON.parse(cached);
          const updatedList = currentList.map((a) =>
            a.id === id ? { ...a, ...fallbackItem } : fallbackItem.isDefault ? { ...a, isDefault: false } : a
          );
          await storage.setItem(STORAGE_SAVED_ADDRESSES_KEY, JSON.stringify(updatedList));
        }
      } catch (e) {}

      return fallbackItem;
    }
  },

  /**
   * DELETE /api/ecommerce/client/addresses/[id]
   * Deletes an address by id.
   * Requires: Bearer Token + x-api-secret
   */
  async deleteAddress(id: string): Promise<boolean> {
    try {
      await apiRequest<any>(API_ENDPOINTS.ADDRESSES.BY_ID(id), {
        method: 'DELETE',
        requiresAuth: true,
      });
    } catch (error) {
      console.warn('[AddressService] DELETE /addresses/[id] failed, proceeding with local purge:', error);
    }

    // Update local cache
    try {
      const cached = await storage.getItem(STORAGE_SAVED_ADDRESSES_KEY);
      if (cached) {
        const currentList: AddressItem[] = JSON.parse(cached);
        const updatedList = currentList.filter((a) => a.id !== id);
        await storage.setItem(STORAGE_SAVED_ADDRESSES_KEY, JSON.stringify(updatedList));
      }
    } catch (e) {}

    return true;
  },

  /**
   * PATCH /api/ecommerce/client/addresses/[id]/default
   * Sets a specific address as default.
   * Requires: Bearer Token + x-api-secret
   */
  async setDefaultAddress(id: string): Promise<boolean> {
    try {
      await apiRequest<any>(API_ENDPOINTS.ADDRESSES.SET_DEFAULT(id), {
        method: 'PATCH',
        body: { isDefault: true, default: true },
        requiresAuth: true,
      });
    } catch (error) {
      console.warn('[AddressService] PATCH /addresses/[id]/default failed, setting locally:', error);
    }

    // Update local cache
    try {
      const cached = await storage.getItem(STORAGE_SAVED_ADDRESSES_KEY);
      if (cached) {
        const currentList: AddressItem[] = JSON.parse(cached);
        const updatedList = currentList.map((a) => ({
          ...a,
          isDefault: a.id === id,
        }));
        await storage.setItem(STORAGE_SAVED_ADDRESSES_KEY, JSON.stringify(updatedList));
      }
    } catch (e) {}

    return true;
  },

  /**
   * Retrieves locally cached addresses directly
   */
  async getCachedAddresses(): Promise<AddressItem[]> {
    try {
      const cached = await storage.getItem(STORAGE_SAVED_ADDRESSES_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed)) {
          return parsed.map(normalizeAddress);
        }
      }
    } catch (e) {}
    return [];
  },
};
