/**
 * Push Notification Device Token RTK Query API
 * Connects directly to POST /api/ecommerce/notifications/token
 */

import { baseApi } from './baseApi';
import { API_ENDPOINTS } from '../endpoints';

export interface RegisterPushTokenPayload {
  fcmToken: string;
  platform?: 'android' | 'ios' | 'web' | string;
}

export interface RegisterPushTokenResponse {
  success: boolean;
  message: string;
  token?: string;
  platform?: string;
}

export interface AppNotificationItem {
  id?: string;
  _id?: string;
  title?: string;
  message?: string;
  body?: string;
  time?: string;
  createdAt?: string;
  type?: string;
  isRead?: boolean;
  data?: any;
}

export const notificationApi = baseApi.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    registerPushToken: builder.mutation<RegisterPushTokenResponse, RegisterPushTokenPayload>({
      query: (body) => ({
        url: API_ENDPOINTS.NOTIFICATIONS.TOKEN,
        method: 'POST',
        body: {
          fcmToken: body.fcmToken,
          platform: body.platform || 'android',
        },
      }),
      invalidatesTags: ['Notifications'],
    }),

    getNotifications: builder.query<{ success: boolean; notifications?: AppNotificationItem[]; data?: AppNotificationItem[] }, void>({
      query: () => ({
        url: API_ENDPOINTS.NOTIFICATIONS.BASE,
        method: 'GET',
      }),
      providesTags: ['Notifications'],
    }),
  }),
});

export const { useRegisterPushTokenMutation, useGetNotificationsQuery, useLazyGetNotificationsQuery } = notificationApi;
