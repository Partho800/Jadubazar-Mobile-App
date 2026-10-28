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
    }),
  }),
});

export const { useRegisterPushTokenMutation } = notificationApi;
