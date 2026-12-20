/**
 * Orders, Cart Validation, & Rider Tracking RTK Query Endpoints
 */

import { baseApi } from './baseApi';
import { API_ENDPOINTS } from '../endpoints';
import { extractItemImage } from '../config';

export interface DeliveryVerificationPayload {
  otp: string;
  qrCode: string;
  qrPayload?: string;
  expiresAt?: string;
  validitySeconds?: number;
  remainingSeconds?: number;
  isExpired?: boolean;
}

export interface DeliveryQrResponse {
  success: boolean;
  message?: string;
  orderId?: string;
  deliveryVerification?: DeliveryVerificationPayload;
}

/**
 * Calls GET or POST /orders/:id/generate-qr with automatic saleNumber fallback on 404.
 */
async function callOrderQrEndpoint(
  fetchWithBQ: any,
  method: 'GET' | 'POST',
  arg: string | { orderId: string; saleNumber?: string }
) {
  const orderId = typeof arg === 'string' ? arg : arg.orderId;
  const saleNumber = typeof arg === 'string' ? undefined : arg.saleNumber;

  let result = await fetchWithBQ({
    url: API_ENDPOINTS.ORDERS.GENERATE_QR(encodeURIComponent(orderId)),
    method,
  });

  if (
    result.error &&
    (result.error.status === 404 || result.error.status === 'PARSING_ERROR') &&
    saleNumber &&
    saleNumber !== orderId
  ) {
    result = await fetchWithBQ({
      url: API_ENDPOINTS.ORDERS.GENERATE_QR(encodeURIComponent(saleNumber)),
      method,
    });
  }

  if (result.error) {
    return { error: result.error };
  }
  if ((result.data as any)?.success === false) {
    return {
      error: {
        status: 400,
        data: result.data,
      } as any,
    };
  }
  return { data: result.data as DeliveryQrResponse };
}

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

    validateCoupon: builder.mutation<
      any,
      { code: string; category?: string; subtotal?: number; subTotal?: number }
    >({
      query: (body) => ({
        url: API_ENDPOINTS.CART.VALIDATE_COUPON,
        method: 'POST',
        body: {
          code: body.code,
          ...(body.category ? { category: body.category } : {}),
          subTotal: body.subTotal ?? body.subtotal ?? 0,
        },
      }),
    }),

    getOrders: builder.query<any[], void>({
      async queryFn(_arg, _queryApi, _extraOptions, fetchWithBQ) {
        const ordersResult = await fetchWithBQ({
          url: `${API_ENDPOINTS.ORDERS.BASE}?limit=100`,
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

        // Format delivery addresses and normalize item images cleanly
        let enrichedOrders = rawList.map((order: any) => {
          let formattedAddress = order.deliveryAddress;
          const rawAddrObj =
            order.deliveryAddress && typeof order.deliveryAddress === 'object'
              ? order.deliveryAddress
              : null;
          if (rawAddrObj) {
            const addr = rawAddrObj;
            const parts = [addr.addressLine || addr.address || addr.street, addr.city, addr.district].filter(Boolean);
            formattedAddress = parts.length > 0 ? parts.join(', ') : (addr.recipientName || 'Dhaka, Bangladesh');
          }
          const rawItems = order.items || order.products || order.orderItems;
          const normalizedItems = Array.isArray(rawItems)
            ? rawItems.map((it: any) => {
                const img = extractItemImage(it, order);
                return img ? { ...it, image: img } : it;
              })
            : rawItems;

          return {
            ...order,
            ...(rawAddrObj?.startOtp ? { startOtp: String(rawAddrObj.startOtp) } : {}),
            ...(rawAddrObj?.startOtpVerified !== undefined
              ? { startOtpVerified: Boolean(rawAddrObj.startOtpVerified) }
              : {}),
            ...(Array.isArray(normalizedItems) ? { items: normalizedItems } : {}),
            deliveryAddress: formattedAddress,
          };
        });

        // Enrich missing item details/images from /orders/:id for orders lacking item images
        const ordersNeedingDetails = enrichedOrders
          .map((o, idx) => ({ o, idx }))
          .filter(({ o, idx }) => {
            if (idx >= 12) return false;
            const arr = o.items || o.products || o.orderItems || [];
            return !Array.isArray(arr) || arr.length === 0 || arr.some((it: any) => !extractItemImage(it, o));
          });

        if (ordersNeedingDetails.length > 0) {
          await Promise.all(
            ordersNeedingDetails.map(async ({ o, idx }) => {
              const target = o.id || o._id || o.saleNumber || o.orderNumber;
              if (!target) return;
              try {
                const detailRes = await fetchWithBQ({
                  url: API_ENDPOINTS.ORDERS.BY_ID(encodeURIComponent(String(target))),
                  method: 'GET',
                });
                const detailOrder = (detailRes?.data as any)?.order || (detailRes?.data as any)?.data || detailRes?.data;
                const detailItems = detailOrder?.items || detailOrder?.products || detailOrder?.orderItems;
                if (Array.isArray(detailItems) && detailItems.length > 0) {
                  enrichedOrders[idx] = {
                    ...enrichedOrders[idx],
                    items: detailItems.map((it: any) => {
                      const img = extractItemImage(it, detailOrder);
                      return img ? { ...it, image: img } : it;
                    }),
                  };
                }
              } catch {
                // ignore detail fallback failure
              }
            })
          );
        }

        // If any items still lack an image, resolve from catalog products in a single batch lookup
        const stillMissingImg = enrichedOrders.some((o) => {
          const arr = o.items || o.products || o.orderItems || [];
          return Array.isArray(arr) && arr.some((it: any) => !extractItemImage(it, o));
        });

        if (stillMissingImg) {
          try {
            const catRes = await fetchWithBQ({
              url: `${API_ENDPOINTS.CATALOG.RETAIL.PRODUCTS}?limit=100`,
              method: 'GET',
            });
            const catProducts: any[] = (catRes?.data as any)?.products || (catRes?.data as any)?.data || [];
            if (Array.isArray(catProducts) && catProducts.length > 0) {
              const byId = new Map<string, string>();
              const byName = new Map<string, string>();
              for (const p of catProducts) {
                const img = extractItemImage(p);
                if (!img) continue;
                if (p.id) byId.set(String(p.id), img);
                if (p._id) byId.set(String(p._id), img);
                if (p.slug) byId.set(String(p.slug), img);
                if (p.name) byName.set(String(p.name).toLowerCase().trim(), img);
              }
              enrichedOrders = enrichedOrders.map((o) => {
                const arr = o.items || o.products || o.orderItems;
                if (!Array.isArray(arr)) return o;
                return {
                  ...o,
                  items: arr.map((it: any) => {
                    if (extractItemImage(it, o)) return it;
                    const pid = String(it.productId || it.itemId || it.id || '');
                    const pname = String(it.name || it.title || it.productName || '').toLowerCase().trim();
                    const matchedImg =
                      (pid && byId.get(pid)) ||
                      (pname && byName.get(pname)) ||
                      '';
                    return matchedImg ? { ...it, image: matchedImg } : it;
                  }),
                };
              });
            }
          } catch {
            // ignore catalog fallback failure
          }
        }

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
        if ((result.data as any)?.success === false) {
          return {
            error: {
              status: 400,
              data: result.data,
            } as any,
          };
        }
        return { data: result.data };
      },
      invalidatesTags: ['Orders'],
    }),

    getOrderCancellationStatus: builder.query<
      {
        success: boolean;
        orderId?: string;
        saleNumber?: string;
        status?: string;
        deliveryStatus?: string;
        canDirectCancel?: boolean;
        canRequestCancellation?: boolean;
        isCancellationPending?: boolean;
        cancellationRequest?: any;
      },
      string | { orderId: string; saleNumber?: string }
    >({
      async queryFn(arg, _queryApi, _extraOptions, fetchWithBQ) {
        const orderId = typeof arg === 'string' ? arg : arg.orderId;
        const saleNumber = typeof arg === 'string' ? undefined : arg.saleNumber;

        let result = await fetchWithBQ({
          url: API_ENDPOINTS.ORDERS.CANCEL(encodeURIComponent(orderId)),
          method: 'GET',
        });

        if (
          result.error &&
          (result.error.status === 404 || result.error.status === 'PARSING_ERROR') &&
          saleNumber &&
          saleNumber !== orderId
        ) {
          result = await fetchWithBQ({
            url: API_ENDPOINTS.ORDERS.CANCEL(encodeURIComponent(saleNumber)),
            method: 'GET',
          });
        }

        if (result.error) {
          return { error: result.error };
        }
        return { data: result.data as any };
      },
      providesTags: (_result, _error, arg) => {
        const id = typeof arg === 'string' ? arg : arg.orderId;
        return [{ type: 'Orders', id: `CANCEL_ELIGIBILITY_${id}` }, 'Orders'];
      },
    }),

    getDeliveryQrStatus: builder.query<
      DeliveryQrResponse,
      string | { orderId: string; saleNumber?: string }
    >({
      async queryFn(arg, _queryApi, _extraOptions, fetchWithBQ) {
        return callOrderQrEndpoint(fetchWithBQ, 'GET', arg);
      },
      providesTags: (_result, _error, arg) => {
        const id = typeof arg === 'string' ? arg : arg.orderId;
        return [{ type: 'Orders', id: `DELIVERY_QR_${id}` }];
      },
    }),

    generateDeliveryQr: builder.mutation<
      DeliveryQrResponse,
      string | { orderId: string; saleNumber?: string }
    >({
      async queryFn(arg, _queryApi, _extraOptions, fetchWithBQ) {
        return callOrderQrEndpoint(fetchWithBQ, 'POST', arg);
      },
      invalidatesTags: (_result, _error, arg) => {
        const id = typeof arg === 'string' ? arg : arg.orderId;
        return [{ type: 'Orders', id: `DELIVERY_QR_${id}` }];
      },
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
  useGetOrderCancellationStatusQuery,
  useLazyGetOrderCancellationStatusQuery,
  useGetDeliveryQrStatusQuery,
  useLazyGetDeliveryQrStatusQuery,
  useGenerateDeliveryQrMutation,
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
