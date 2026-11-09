/**
 * Orders, Cart Validation, & Rider Tracking RTK Query Endpoints
 */

import { baseApi } from './baseApi';
import { API_ENDPOINTS } from '../endpoints';

export const orderApi = baseApi.injectEndpoints({
  overrideExisting: true,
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
      async queryFn(_arg, _queryApi, _extraOptions, fetchWithBQ) {
        const ordersResult = await fetchWithBQ({
          url: API_ENDPOINTS.ORDERS.BASE,
          method: 'GET',
        });
        if (ordersResult.error) return { error: ordersResult.error };

        const rawData = ordersResult.data as any;
        const rawList: any[] = Array.isArray(rawData)
          ? rawData
          : Array.isArray(rawData?.orders)
          ? rawData.orders
          : Array.isArray(rawData?.data)
          ? rawData.data
          : [];

        // Format delivery addresses cleanly and safely without heavy sub-request storms
        const enrichedOrders = rawList.map((order: any) => {
          let formattedAddress = order.deliveryAddress;
          if (order.deliveryAddress && typeof order.deliveryAddress === 'object') {
            const addr = order.deliveryAddress;
            const parts = [addr.addressLine || addr.address || addr.street, addr.city, addr.district].filter(Boolean);
            formattedAddress = parts.length > 0 ? parts.join(', ') : (addr.recipientName || 'Dhaka, Bangladesh');
          }
          return {
            ...order,
            deliveryAddress: formattedAddress,
          };
        });

        return { data: enrichedOrders };
      },
      providesTags: ['Orders'],
    }),

    getOrderById: builder.query<any, string>({
      query: (id) => ({
        url: API_ENDPOINTS.ORDERS.BY_ID(id),
        method: 'GET',
      }),
    }),

    cancelOrder: builder.mutation<
      any,
      string | { orderId: string; saleNumber?: string; reason: string; note?: string }
    >({
      async queryFn(arg, _queryApi, _extraOptions, fetchWithBQ) {
        const orderId = typeof arg === 'string' ? arg : arg.orderId;
        const saleNumber = typeof arg === 'string' ? undefined : arg.saleNumber;
        const body =
          typeof arg === 'string'
            ? { reason: 'Customer requested cancellation' }
            : { reason: arg.reason, note: arg.note };

        // 1. Primary endpoint: /orders/{orderId}/cancel
        let result = await fetchWithBQ({
          url: `/orders/${encodeURIComponent(orderId)}/cancel`,
          method: 'POST',
          body,
        });

        // 2. If 404 and saleNumber exists, retry with saleNumber (e.g. JB-ECOM-...)
        if (result.error && (result.error.status === 404 || result.error.status === 'PARSING_ERROR') && saleNumber && saleNumber !== orderId) {
          result = await fetchWithBQ({
            url: `/orders/${encodeURIComponent(saleNumber)}/cancel`,
            method: 'POST',
            body,
          });
        }

        // 3. Fallback: /orders/{orderId}/cancel-request
        if (result.error && (result.error.status === 404 || result.error.status === 'PARSING_ERROR')) {
          result = await fetchWithBQ({
            url: `/orders/${encodeURIComponent(orderId)}/cancel-request`,
            method: 'POST',
            body,
          });
        }

        if (result.error) {
          return { error: result.error };
        }
        return { data: result.data };
      },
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

    sendRiderMessage: builder.mutation<any, { orderId: string; message: string; imageUrl?: string }>({
      query: ({ orderId, message, imageUrl }) => ({
        url: API_ENDPOINTS.ORDERS.RIDER_CHAT(orderId),
        method: 'POST',
        body: { message, imageUrl },
      }),
      invalidatesTags: (_result, _error, { orderId }) => [{ type: 'Orders', id: `RIDER_CHAT_${orderId}` }],
    }),

    markRiderChatRead: builder.mutation<any, string>({
      query: (orderId) => ({
        url: API_ENDPOINTS.ORDERS.RIDER_CHAT_READ(orderId),
        method: 'PATCH',
      }),
      invalidatesTags: (_result, _error, orderId) => [{ type: 'Orders', id: `RIDER_CHAT_${orderId}` }],
    }),

    getRiderChat: builder.query<
      {
        success: boolean;
        orderId: string;
        saleNumber?: string;
        rider?: any;
        messages: Array<{
          id: string;
          orderId?: string;
          senderId?: string;
          recipientId?: string;
          sender: 'user' | 'rider' | 'customer';
          text?: string;
          message?: string;
          imageUrl?: string | null;
          time?: string;
          timestamp?: string;
        }>;
      },
      string
    >({
      query: (orderId) => ({
        url: API_ENDPOINTS.ORDERS.RIDER_CHAT(orderId),
        method: 'GET',
      }),
      providesTags: (_result, _error, orderId) => [{ type: 'Orders', id: `RIDER_CHAT_${orderId}` }],
    }),

    getOrderTracking: builder.query<any, string>({
      query: (orderId) => ({
        url: API_ENDPOINTS.ORDERS.TRACKING(orderId),
        method: 'GET',
      }),
      providesTags: (_result, _error, orderId) => [{ type: 'Orders', id: `TRACKING_${orderId}` }],
    }),

    getRiders: builder.query<{ success: boolean; assignedRiders: any[]; deliveryPartners: any[] }, void>({
      query: () => ({
        url: API_ENDPOINTS.RIDERS.BASE,
        method: 'GET',
      }),
      providesTags: ['Orders'],
    }),

    getRiderLocation: builder.query<
      {
        success: boolean;
        message?: string;
        data?: {
          orderId: string;
          riderId?: string;
          latitude: number;
          longitude: number;
          heading?: number;
          speed?: number;
          updatedAt?: string;
        };
      },
      string
    >({
      query: (orderId) => ({
        url: API_ENDPOINTS.RIDERS.LOCATION(orderId),
        method: 'GET',
      }),
      providesTags: (_result, _error, orderId) => [{ type: 'Orders', id: `RIDER_LOC_${orderId}` }],
    }),

    getOrderInvoice: builder.query<any, { orderId: string; format?: 'json' | 'html' | 'pdf' }>({
      query: ({ orderId, format = 'json' }) => ({
        url: API_ENDPOINTS.ORDERS.INVOICE(orderId, format),
        method: 'GET',
      }),
    }),

    initiateCall: builder.mutation<
      any,
      {
        orderId: string | number;
        callerRole?: string;
        callPurpose?: string;
        callType?: string;
        customerId?: string;
        customerPhone?: string;
      }
    >({
      query: ({
        orderId,
        callerRole = 'customer',
        callPurpose = 'GENERAL_INQUIRY',
        callType = 'voip',
        customerId,
        customerPhone,
      }) => ({
        url: API_ENDPOINTS.ORDERS.RIDER_CALL(String(orderId)),
        method: 'POST',
        body: {
          caller_role: callerRole,
          order_id: orderId === 'support' ? null : orderId,
          call_purpose: callPurpose,
          call_type: callType,
          customer_id: customerId,
          customer_phone: customerPhone,
        },
      }),
    }),

    endCall: builder.mutation<
      any,
      { orderId: string | number; callSessionId?: string; durationSeconds: number }
    >({
      query: ({ orderId, callSessionId, durationSeconds }) => ({
        url: API_ENDPOINTS.ORDERS.RIDER_CALL(String(orderId)),
        method: 'POST',
        body: {
          caller_role: 'customer',
          status: 'completed',
          call_session_id: callSessionId,
          duration_seconds: durationSeconds,
        },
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
  useMarkRiderChatReadMutation,
  useGetRiderChatQuery,
  useGetOrderTrackingQuery,
  useGetRidersQuery,
  useGetRiderLocationQuery,
  useGetOrderInvoiceQuery,
  useLazyGetOrderInvoiceQuery,
  useInitiateCallMutation,
  useEndCallMutation,
} = orderApi;
