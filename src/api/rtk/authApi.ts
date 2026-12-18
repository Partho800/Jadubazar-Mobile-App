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
  phoneVerificationToken?: string;
}

export interface GoogleAuthRequest {
  email?: string;
  name?: string;
  image?: string;
  googleId?: string;
  phone?: string;
  idToken?: string;
}

export interface PostLoginLanding {
  platform?: string;
  vertical?: string;
  route?: string;
  order?: number;
  matchedRuleId?: string | null;
  matchedRuleName?: string | null;
  reason?: string;
  userType?: string;
  platforms?: Record<string, any>;
}

export interface AuthResponse {
  success: boolean;
  token?: string;
  user?: any;
  data?: any;
  customer?: any;
  client?: any;
  postLoginLanding?: PostLoginLanding;
  phoneVerified?: boolean;
  requiresPhoneVerification?: boolean;
  verified?: boolean;
  phoneVerificationToken?: string;
  message?: string;
  error?: string;
}

export const authApi = baseApi.injectEndpoints({
  overrideExisting: true,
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
          platform: 'mobile',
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
        body: { ...data, platform: 'mobile' },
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

    googleAuth: builder.mutation<AuthResponse, GoogleAuthRequest>({
      query: (payload) => ({
        url: API_ENDPOINTS.AUTH.GOOGLE,
        method: 'POST',
        body: { ...payload, platform: 'mobile' },
      }),
      transformResponse: (response: any) => {
        const token = response?.token || response?.data?.token;
        const user = response?.client || response?.user || response?.data?.user || response?.data?.client || response?.data?.customer || response?.customer || response?.data;
        return {
          ...response,
          token,
          user,
          client: response?.client,
        };
      },
      invalidatesTags: ['User'],
      async onQueryStarted(arg, { queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          if (data?.token) {
            await storage.setItem('auth_token', data.token);
            const userObj = data.client || data.user || data.data?.client || data.data?.user;
            if (userObj) {
              await storage.setItem('auth_user', JSON.stringify(userObj));
            }
          }
        } catch (e) {}
      },
    }),

    getMe: builder.query<any, void>({
      query: () => ({
        url: `${API_ENDPOINTS.AUTH.ME}?platform=mobile`,
        method: 'GET',
      }),
      providesTags: ['User'],
    }),

    updateProfile: builder.mutation<any, Record<string, any>>({
      query: (data) => {
        const payload: Record<string, any> = { ...data };
        if (data.name) {
          payload.fullName = data.name;
          payload.full_name = data.name;
          payload.client_name = data.name;
        }
        if (data.phone) {
          payload.phoneNumber = data.phone;
          payload.phone_no = data.phone;
          payload.mobile = data.phone;
          payload.mobile_number = data.phone;
          payload.contact_no = data.phone;
        }
        if (data.dateOfBirth) {
          payload.date_of_birth = data.dateOfBirth;
          payload.dob = data.dateOfBirth;
          payload.birth_date = data.dateOfBirth;
        }
        if (data.address) {
          payload.deliveryAddress = data.address;
          payload.delivery_address = data.address;
        }
        return {
          url: API_ENDPOINTS.AUTH.ME,
          method: 'PUT',
          body: payload,
        };
      },
      invalidatesTags: ['User'],
      async onQueryStarted(arg, { queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          const userObj =
            data?.client ||
            data?.data?.client ||
            data?.user ||
            data?.data?.user ||
            data?.customer ||
            data?.data;
          if (userObj) {
            await storage.setItem('auth_user', JSON.stringify(userObj));
          }
        } catch (e) {}
      },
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

    sendOtp: builder.mutation<
      { success: boolean; message: string; phone: string; expiresIn?: number; debugOtp?: string },
      { phone: string; purpose?: 'google_link' | 'registration' | 'login' }
    >({
      query: ({ phone, purpose }) => ({
        url: API_ENDPOINTS.AUTH.OTP_SEND,
        method: 'POST',
        body: { phone: phone.trim(), ...(purpose ? { purpose } : {}) },
      }),
    }),

    verifyOtp: builder.mutation<
      AuthResponse,
      { phone: string; otp: string; name?: string; purpose?: 'google_link' | 'registration' | 'login' }
    >({
      query: ({ phone, otp, name, purpose }) => ({
        url: API_ENDPOINTS.AUTH.OTP_VERIFY,
        method: 'POST',
        body: {
          phone: phone.trim(),
          otp: otp.trim(),
          name: name?.trim(),
          ...(purpose ? { purpose } : {}),
          platform: 'mobile',
        },
      }),
      transformResponse: (response: any) => {
        if (response?.success === false || response?.status === 'error' || response?.error) {
          const errMsg = response?.message || response?.error || 'Invalid or expired OTP verification code.';
          throw new Error(errMsg);
        }
        const token = response?.token || response?.data?.token;
        return {
          success: response?.success ?? true,
          token,
          user: response?.client || response?.user || response?.data?.user,
          customer: response?.client || response?.user,
          postLoginLanding: response?.postLoginLanding,
          verified: response?.verified,
          phoneVerificationToken: response?.phoneVerificationToken,
          phoneVerified: response?.phoneVerified,
          requiresPhoneVerification: response?.requiresPhoneVerification,
          message: response?.message,
        };
      },
      invalidatesTags: ['User'],
      async onQueryStarted(arg, { queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          if (data?.token) {
            await storage.setItem('auth_token', data.token);
            const userObj = data.user || data.customer;
            if (userObj) {
              await storage.setItem('auth_user', JSON.stringify(userObj));
            }
          }
        } catch (e) {}
      },
    }),

    googleVerifyPhone: builder.mutation<AuthResponse, { phone: string; otp: string }>({
      query: ({ phone, otp }) => ({
        url: API_ENDPOINTS.AUTH.GOOGLE_VERIFY_PHONE,
        method: 'POST',
        body: { phone: phone.trim(), otp: otp.trim(), platform: 'mobile' },
      }),
      transformResponse: (response: any) => {
        const token = response?.token || response?.data?.token;
        const user = response?.client || response?.user || response?.data?.client || response?.data?.user || response?.data;
        return {
          ...response,
          token,
          user,
          client: response?.client,
        };
      },
      invalidatesTags: ['User'],
      async onQueryStarted(arg, { queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          if (data?.token) {
            await storage.setItem('auth_token', data.token);
            const userObj = data.client || data.user || data.data?.client || data.data?.user;
            if (userObj) {
              await storage.setItem('auth_user', JSON.stringify(userObj));
            }
          }
        } catch (e) {}
      },
    }),

    deleteAccount: builder.mutation<{ success: boolean; message?: string; error?: string }, { reason?: string } | void>({
      query: (body) => ({
        url: API_ENDPOINTS.AUTH.DELETE_ACCOUNT,
        method: 'DELETE',
        body: body || { reason: 'In-app user account deletion request' },
      }),
      invalidatesTags: ['User'],
    }),
  }),
});

export const {
  useCheckConnectionQuery,
  useLoginMutation,
  useRegisterMutation,
  useGoogleAuthMutation,
  useGetMeQuery,
  useLazyGetMeQuery,
  useUpdateProfileMutation,
  useLogoutMutation,
  useDeleteAccountMutation,
  useChangePasswordMutation,
  useForgotPasswordMutation,
  useResetPasswordMutation,
  useSendOtpMutation,
  useVerifyOtpMutation,
  useGoogleVerifyPhoneMutation,
} = authApi;
