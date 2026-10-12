/**
 * Orders, Cart Validation, & Rider Tracking RTK Query Endpoints
 */

import { baseApi } from './baseApi';
import { API_ENDPOINTS } from '../endpoints';

export const orderApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    validateCart: builder.mutation<any, { items: any[] }>({
      query: (body) => ({
        url: API_ENDPOINTS.CART.VALIDATE,
        method: 'POST',
        body,
      }),
    }),

    validateCoupon: builder.mutation<any, { code: string; subtotal?: number }>({
      query: (body) => ({
        url: API_ENDPOINTS.CART.VALIDATE_COUPON,
        method: 'POST',
        body,
      }),
    }),

    getOrders: builder.query<any[], void>({
      query: () => ({
        url: API_ENDPOINTS.ORDERS.BASE,
        method: 'GET',
      }),
      providesTags: ['Orders'],
    }),

    getOrderById: builder.query<any, string>({
      query: (id) => ({
        url: API_ENDPOINTS.ORDERS.BY_ID(id),
        method: 'GET',
      }),
    }),

    cancelOrder: builder.mutation<any, string>({
      query: (id) => ({
        url: API_ENDPOINTS.ORDERS.CANCEL(id),
        method: 'POST',
      }),
      invalidatesTags: ['Orders'],
    }),

    getRiderByOrder: builder.query<any, string>({
      query: (id) => ({
        url: API_ENDPOINTS.ORDERS.RIDER(id),
        method: 'GET',
      }),
    }),

    createOrder: builder.mutation<any, any>({
      query: (body) => ({
        url: API_ENDPOINTS.ORDERS.BASE,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Orders', 'Cart'],
    }),

    sendRiderMessage: builder.mutation<any, { orderId: string; message: string }>({
      query: ({ orderId, message }) => ({
        url: API_ENDPOINTS.ORDERS.RIDER_CHAT(orderId),
        method: 'POST',
        body: { message },
      }),
    }),
  }),
});

export const {
  useValidateCartMutation,
  useValidateCouponMutation,
  useGetOrdersQuery,
  useGetOrderByIdQuery,
  useCancelOrderMutation,
  useGetRiderByOrderQuery,
  useCreateOrderMutation,
  useSendRiderMessageMutation,
} = orderApi;
