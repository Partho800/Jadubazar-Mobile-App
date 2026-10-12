/**
 * Auth & Customer Session RTK Query Endpoints
 */

import { baseApi } from './baseApi';
import { API_ENDPOINTS } from '../endpoints';
import { storage } from '../../storage/storage';

export interface LoginRequest {
  username?: string;
  email?: string;
  phone?: string;
  password?: string;
  emailOrPhone?: string;
}

export interface RegisterRequest {
  name: string;
  email?: string;
  phone?: string;
  password?: string;
}

export interface AuthResponse {
  success: boolean;
  token?: string;
  user?: any;
  data?: any;
  customer?: any;
  message?: string;
  error?: string;
}

export const authApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    checkConnection: builder.query<any, void>({
      query: () => ({
        url: API_ENDPOINTS.CONNECTION,
        method: 'GET',
      }),
    }),

    login: builder.mutation<AuthResponse, LoginRequest>({
      query: (credentials) => {
        const rawIdentifier = (credentials.emailOrPhone || credentials.username || credentials.email || credentials.phone || '').trim();
        const isEmail = rawIdentifier.includes('@');
        const payload = {
          username: rawIdentifier,
          email: isEmail ? rawIdentifier : undefined,
          phone: !isEmail ? rawIdentifier : undefined,
          password: credentials.password,
        };
        return {
          url: API_ENDPOINTS.AUTH.LOGIN,
          method: 'POST',
          body: payload,
        };
      },
      transformResponse: (response: any) => {
        const token = response?.token || response?.data?.token;
        const user = response?.user || response?.data?.user || response?.data?.customer || response?.customer || response?.data;
        return {
          ...response,
          token,
          user,
        };
      },
      invalidatesTags: ['User'],
      async onQueryStarted(arg, { queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          if (data?.token) {
            await storage.setItem('auth_token', data.token);
            const userObj = data.user || data.data?.user || data.data?.customer || data.customer;
            if (userObj) {
              await storage.setItem('auth_user', JSON.stringify(userObj));
            }
          }
        } catch (e) {}
      },
    }),

    register: builder.mutation<AuthResponse, RegisterRequest>({
      query: (data) => ({
        url: API_ENDPOINTS.AUTH.REGISTER,
        method: 'POST',
        body: data,
      }),
      transformResponse: (response: any) => {
        const token = response?.token || response?.data?.token;
        const user = response?.user || response?.data?.user || response?.data?.customer || response?.customer || response?.data;
        return {
          ...response,
          token,
          user,
        };
      },
      invalidatesTags: ['User'],
      async onQueryStarted(arg, { queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          if (data?.token) {
            await storage.setItem('auth_token', data.token);
            const userObj = data.user || data.data?.user || data.data?.customer || data.customer;
            if (userObj) {
              await storage.setItem('auth_user', JSON.stringify(userObj));
            }
          }
        } catch (e) {}
      },
    }),

    getMe: builder.query<any, void>({
      query: () => ({
        url: API_ENDPOINTS.AUTH.ME,
        method: 'GET',
      }),
      providesTags: ['User'],
    }),

    logout: builder.mutation<any, void>({
      query: () => ({
        url: API_ENDPOINTS.AUTH.LOGOUT,
        method: 'POST',
      }),
      invalidatesTags: ['User', 'Addresses', 'Orders'],
      async onQueryStarted(arg, { queryFulfilled }) {
        try {
          await queryFulfilled;
        } finally {
          storage.removeItemSync('auth_token');
          storage.removeItemSync('auth_user');
          storage.removeItemSync('jadubazar_is_logged_in');
          await storage.removeItem('auth_token');
          await storage.removeItem('auth_user');
          await storage.removeItem('jadubazar_is_logged_in');
        }
      },
    }),

    changePassword: builder.mutation<any, { currentPassword?: string; oldPassword?: string; newPassword: string }>({
      query: (body) => ({
        url: API_ENDPOINTS.AUTH.CHANGE_PASSWORD,
        method: 'POST',
        body,
      }),
    }),

    forgotPassword: builder.mutation<any, { emailOrPhone: string }>({
      query: (data) => {
        const raw = data.emailOrPhone.trim();
        const isEmail = raw.includes('@');
        return {
          url: API_ENDPOINTS.AUTH.FORGOT_PASSWORD,
          method: 'POST',
          body: {
            emailOrPhone: raw,
            email: isEmail ? raw : undefined,
            phone: !isEmail ? raw : undefined,
          },
        };
      },
    }),

    resetPassword: builder.mutation<any, { code?: string; token?: string; otp?: string; newPassword: string; emailOrPhone?: string }>({
      query: (data) => ({
        url: API_ENDPOINTS.AUTH.RESET_PASSWORD,
        method: 'POST',
        body: {
          code: data.code || data.token || data.otp,
          token: data.token || data.code || data.otp,
          otp: data.otp || data.code || data.token,
          newPassword: data.newPassword,
          emailOrPhone: data.emailOrPhone,
        },
      }),
    }),
  }),
});

export const {
  useCheckConnectionQuery,
  useLoginMutation,
  useRegisterMutation,
  useGetMeQuery,
  useLazyGetMeQuery,
  useLogoutMutation,
  useChangePasswordMutation,
  useForgotPasswordMutation,
  useResetPasswordMutation,
} = authApi;
