/**
 * Pharmacy Vertical RTK Query Endpoints
 */

import { baseApi } from './baseApi';
import { API_ENDPOINTS } from '../endpoints';
import {
  PharmacyProduct,
  PharmacyGeneric,
  PharmacyGroup,
  PharmacyPageFeed,
  PrescriptionRecord,
  PrescriptionSubmitPayload,
  PrescriptionSubmitResponse,
  pharmacyService,
} from '../services/pharmacy.service';

export const pharmacyApi = baseApi.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    getPharmacyHome: builder.query<any, void>({
      query: () => ({
        url: API_ENDPOINTS.CATALOG.PHARMACY.HOME,
        method: 'GET',
      }),
      providesTags: ['PharmacyHome'],
    }),

    getPharmacyProducts: builder.query<PharmacyProduct[], { search?: string; category?: string; generic?: string; group?: string; page?: number; limit?: number } | void>({
      query: (filter) => {
        const queryParts: string[] = [];
        if (filter?.page) queryParts.push(`page=${filter.page}`);
        if (filter?.limit) queryParts.push(`limit=${filter.limit}`);
        if (filter?.search) queryParts.push(`search=${encodeURIComponent(filter.search)}`);
        if (filter?.category) queryParts.push(`category=${encodeURIComponent(filter.category)}`);
        if (filter?.generic) queryParts.push(`generic=${encodeURIComponent(filter.generic)}`);
        if (filter?.group) queryParts.push(`group=${encodeURIComponent(filter.group)}`);
        const qs = queryParts.length > 0 ? `?${queryParts.join('&')}` : '';
        return {
          url: `${API_ENDPOINTS.CATALOG.PHARMACY.PRODUCTS}${qs}`,
          method: 'GET',
        };
      },
      providesTags: ['PharmacyProducts'],
    }),

    getPharmacyGenerics: builder.query<PharmacyGeneric[], { search?: string; page?: number; limit?: number } | void>({
      query: (filter) => {
        const queryParts: string[] = [];
        if (filter?.page) queryParts.push(`page=${filter.page}`);
        if (filter?.limit) queryParts.push(`limit=${filter.limit}`);
        if (filter?.search) queryParts.push(`search=${encodeURIComponent(filter.search)}`);
        const qs = queryParts.length > 0 ? `?${queryParts.join('&')}` : '';
        return {
          url: `${API_ENDPOINTS.CATALOG.PHARMACY.GENERICS}${qs}`,
          method: 'GET',
        };
      },
    }),

    getPharmacyGroups: builder.query<PharmacyGroup[], { search?: string; page?: number; limit?: number } | void>({
      query: (filter) => {
        const queryParts: string[] = [];
        if (filter?.page) queryParts.push(`page=${filter.page}`);
        if (filter?.limit) queryParts.push(`limit=${filter.limit}`);
        if (filter?.search) queryParts.push(`search=${encodeURIComponent(filter.search)}`);
        const qs = queryParts.length > 0 ? `?${queryParts.join('&')}` : '';
        return {
          url: `${API_ENDPOINTS.CATALOG.PHARMACY.GROUPS}${qs}`,
          method: 'GET',
        };
      },
    }),

    getPharmacyPageFeed: builder.query<PharmacyPageFeed, void>({
      queryFn: async () => {
        try {
          const feed = await pharmacyService.getPharmacyPageFeed();
          return { data: feed };
        } catch (error: any) {
          return { error: { status: 'CUSTOM_ERROR', error: error?.message || 'Failed to load pharmacy feed' } };
        }
      },
      providesTags: ['PharmacyHome'],
    }),

    submitPrescription: builder.mutation<PrescriptionSubmitResponse, PrescriptionSubmitPayload>({
      query: (payload) => {
        const img = payload.imageUrl || payload.fileUrl || payload.image;
        const phone = payload.phone || payload.contactNumber;
        return {
          url: API_ENDPOINTS.PRESCRIPTIONS.BASE,
          method: 'POST',
          body: {
            imageUrl: img,
            fileUrl: img,
            notes: payload.notes?.trim() || '',
            deliveryAddress: payload.deliveryAddress?.trim() || '',
            phone: phone?.trim() || undefined,
            contactNumber: phone?.trim() || undefined,
            patientName: payload.patientName?.trim() || undefined,
            patientAge: payload.patientAge || undefined,
          },
        };
      },
      transformResponse: (res: any): PrescriptionSubmitResponse => {
        const record = res?.data || res?.prescription;
        return {
          success: Boolean(res?.success),
          message: res?.message || 'প্রেসক্রিপশন সফলভাবে জমা দেওয়া হয়েছে।',
          data: record,
          prescription: record,
        };
      },
      invalidatesTags: ['Prescriptions', 'Orders'],
    }),

    getPrescriptions: builder.query<PrescriptionRecord[], void>({
      query: () => ({
        url: API_ENDPOINTS.PRESCRIPTIONS.BASE,
        method: 'GET',
      }),
      transformResponse: (res: any): PrescriptionRecord[] => {
        if (Array.isArray(res?.data)) return res.data;
        if (Array.isArray(res)) return res;
        return [];
      },
      providesTags: ['Prescriptions'],
    }),
  }),
});

export const {
  useGetPharmacyHomeQuery,
  useGetPharmacyProductsQuery,
  useGetPharmacyGenericsQuery,
  useGetPharmacyGroupsQuery,
  useGetPharmacyPageFeedQuery,
  useSubmitPrescriptionMutation,
  useGetPrescriptionsQuery,
} = pharmacyApi;
