/**
 * Customer Address Management RTK Query Endpoints
 */

import { baseApi } from './baseApi';
import { API_ENDPOINTS } from '../endpoints';
import { AddressItem, CreateAddressPayload, UpdateAddressPayload } from '../services/address.service';

export const addressApi = baseApi.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    getAddresses: builder.query<AddressItem[], void>({
      query: () => ({
        url: API_ENDPOINTS.ADDRESSES.BASE,
        method: 'GET',
      }),
      transformResponse: (response: any) => {
        const rawList = Array.isArray(response)
          ? response
          : Array.isArray(response?.addresses)
          ? response.addresses
          : Array.isArray(response?.data)
          ? response.data
          : Array.isArray(response?.data?.addresses)
          ? response.data.addresses
          : [];

        return rawList.map((item: any) => ({
          ...item,
          id: String(item.id || item._id || item.addressId || `addr-${Date.now()}`),
          title: String(item.title || item.label || 'Home'),
          addressLine: String(item.addressLine || item.address || item.fullAddress || ''),
          isDefault: Boolean(item.isDefault ?? item.is_default ?? item.default),
          icon: item.icon || 'location-outline',
        }));
      },
      providesTags: ['Addresses'],
    }),

    addAddress: builder.mutation<AddressItem, CreateAddressPayload>({
      query: (body) => ({
        url: API_ENDPOINTS.ADDRESSES.BASE,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Addresses'],
    }),

    updateAddress: builder.mutation<AddressItem, { id: string; data: UpdateAddressPayload }>({
      query: ({ id, data }) => ({
        url: API_ENDPOINTS.ADDRESSES.BY_ID(id),
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: ['Addresses'],
    }),

    deleteAddress: builder.mutation<boolean, string>({
      query: (id) => ({
        url: API_ENDPOINTS.ADDRESSES.BY_ID(id),
        method: 'DELETE',
      }),
      invalidatesTags: ['Addresses'],
    }),

    setDefaultAddress: builder.mutation<any, string>({
      query: (id) => ({
        url: API_ENDPOINTS.ADDRESSES.SET_DEFAULT(id),
        method: 'POST',
      }),
      invalidatesTags: ['Addresses'],
    }),
  }),
});

export const {
  useGetAddressesQuery,
  useAddAddressMutation,
  useUpdateAddressMutation,
  useDeleteAddressMutation,
  useSetDefaultAddressMutation,
} = addressApi;
