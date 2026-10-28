/**
 * On-Demand Services Vertical RTK Query Endpoints
 */

import { baseApi } from './baseApi';
import { API_ENDPOINTS } from '../endpoints';

export interface ServiceItem {
  id: string;
  categoryTag?: string;
  title: string;
  description?: string;
  rating?: number;
  duration?: string;
  price?: number | string;
  imageUrl?: string;
  [key: string]: any;
}

export interface ServiceSlot {
  id: string;
  label: string;
  time?: string;
  available?: boolean;
}

export interface BookServicePayload {
  serviceId: string;
  date: string;
  slotId?: string;
  time?: string;
  notes?: string;
  addressId?: string;
  address?: string;
}

export interface ServicesHomeData {
  settings?: any;
  banner?: any;
  categories?: any[];
  promotions?: any[];
  popularServices?: any[];
  applianceRepair?: any[];
  plumbing?: any[];
  emergencyBanner?: any;
  electrical?: any[];
  cleaning?: any[];
  homeImprovement?: any[];
  personalCare?: any[];
  otherServices?: any[];
  subscriptions?: any;
  guarantees?: any[];
  [key: string]: any;
}

export const servicesApi = baseApi.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    getServicesHome: builder.query<ServicesHomeData, void>({
      query: () => ({
        url: API_ENDPOINTS.CATALOG.SERVICES.HOME,
        method: 'GET',
      }),
      transformResponse: (res: any) => {
        return (res?.data || res) as ServicesHomeData;
      },
      providesTags: ['ServicesHome'],
    }),

    getServicesCatalog: builder.query<any, { category?: string; search?: string } | void>({
      query: (filter) => {
        const queryParts: string[] = [];
        if (filter?.category) queryParts.push(`category=${encodeURIComponent(filter.category)}`);
        if (filter?.search) queryParts.push(`search=${encodeURIComponent(filter.search)}`);
        const qs = queryParts.length > 0 ? `?${queryParts.join('&')}` : '';
        return {
          url: `${API_ENDPOINTS.CATALOG.SERVICES.SERVICES}${qs}`,
          method: 'GET',
        };
      },
      providesTags: ['Services'],
    }),

    getServiceSlots: builder.query<{ date?: string; slots: ServiceSlot[] }, { serviceId?: string; date?: string } | void>({
      query: (params) => {
        const queryParts: string[] = [];
        if (params?.serviceId) queryParts.push(`serviceId=${encodeURIComponent(params.serviceId)}`);
        if (params?.date) queryParts.push(`date=${encodeURIComponent(params.date)}`);
        const qs = queryParts.length > 0 ? `?${queryParts.join('&')}` : '';
        return {
          url: `${API_ENDPOINTS.CATALOG.SERVICES.SLOTS}${qs}`,
          method: 'GET',
        };
      },
      transformResponse: (res: any) => {
        const slots = Array.isArray(res?.slots)
          ? res.slots
          : Array.isArray(res)
          ? res
          : [];
        return {
          date: res?.date,
          slots,
        };
      },
      providesTags: ['ServiceSlots'],
    }),

    bookService: builder.mutation<any, BookServicePayload>({
      query: (payload) => ({
        url: API_ENDPOINTS.CATALOG.SERVICES.BOOK,
        method: 'POST',
      }),
      invalidatesTags: ['Orders', 'ServiceSlots'],
    }),
  }),
});

export const {
  useGetServicesHomeQuery,
  useGetServicesCatalogQuery,
  useGetServiceSlotsQuery,
  useBookServiceMutation,
} = servicesApi;
