/**
 * 24/7 Live Customer Support Chat RTK Query API
 * Connects directly to backend /api/ecommerce/support/chat
 */

import { baseApi } from './baseApi';
import { API_ENDPOINTS } from '../endpoints';

export interface SupportAgent {
  name: string;
  role: string;
  isOnline: boolean;
  isTyping?: boolean;
}

export interface SupportChatMessageItem {
  id: string;
  sender: 'customer' | 'agent' | 'support' | 'user';
  text?: string;
  message?: string;
  time?: string;
  createdAt?: string;
  orderId?: string | null;
  imageUrl?: string | null;
  status?: string;
}

export interface SupportChatResponse {
  success: boolean;
  clientId?: string;
  agent?: SupportAgent;
  messages: SupportChatMessageItem[];
}

export const supportApi = baseApi.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    getSupportChat: builder.query<SupportChatResponse, void>({
      query: () => ({
        url: API_ENDPOINTS.SUPPORT.CHAT,
        method: 'GET',
      }),
      providesTags: ['Support'],
    }),

    sendSupportMessage: builder.mutation<
      { success: boolean; message: SupportChatMessageItem },
      { message: string; orderId?: string; imageUrl?: string }
    >({
      query: (body) => ({
        url: API_ENDPOINTS.SUPPORT.CHAT,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Support'],
    }),
  }),
});

export const { useGetSupportChatQuery, useSendSupportMessageMutation } = supportApi;
