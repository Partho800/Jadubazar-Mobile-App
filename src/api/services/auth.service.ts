/**
 * Authentication Service
 * Communicates with backend ERP auth endpoints without any hardcoded URLs.
 * All paths come from API_ENDPOINTS and Base URL comes from .env.
 */

import { apiRequest } from '../client';
import { API_ENDPOINTS } from '../endpoints';
import { storage } from '../../storage/storage';
import { UserProfile } from '../../context/UserContext';

export interface LoginPayload {
  emailOrPhone: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email?: string;
  phone?: string;
  password: string;
}

export interface AuthResponse {
  success: boolean;
  token?: string;
  user?: any;
  data?: any;
  customer?: any;
  client?: any;
  message?: string;
  msg?: string;
  error?: string;
}

export const authService = {
  /**
   * Log in user via ERP API (/api/ecommerce/auth/login)
   */
  async login(credentials: LoginPayload): Promise<AuthResponse> {
    const rawIdentifier = credentials.emailOrPhone.trim();
    const isEmail = rawIdentifier.includes('@');

    const payload = {
      username: rawIdentifier,
      email: isEmail ? rawIdentifier : undefined,
      phone: !isEmail ? rawIdentifier : undefined,
      password: credentials.password,
    };

    const response = await apiRequest<AuthResponse>(API_ENDPOINTS.AUTH.LOGIN, {
      method: 'POST',
      body: payload,
      requiresAuth: false,
    });

    const userObj =
      response?.user ||
      response?.data?.user ||
      response?.data?.customer ||
      response?.data ||
      response?.customer;

    if (!response?.token) {
      const errorMsg =
        response?.error ||
        response?.message ||
        response?.msg ||
        'Invalid email/phone or password';
      throw new Error(typeof errorMsg === 'string' ? errorMsg : 'Invalid email/phone or password');
    }

    await storage.setItem('auth_token', response.token);
    if (userObj && typeof userObj === 'object') {
      await storage.setItem('auth_user', JSON.stringify(userObj));
    }

    return response;
  },

  /**
   * Register a new user via ERP API (/api/ecommerce/auth/registration)
   */
  async register(data: RegisterPayload): Promise<AuthResponse> {
    const payload: Record<string, any> = {
      name: data.name.trim(),
      password: data.password,
    };

    if (data.email && data.email.trim()) {
      payload.email = data.email.trim();
    }
    if (data.phone && data.phone.trim()) {
      payload.phone = data.phone.trim();
    }

    const response = await apiRequest<AuthResponse>(API_ENDPOINTS.AUTH.REGISTER, {
      method: 'POST',
      body: payload,
      requiresAuth: false,
    });

    const userObj =
      response?.user ||
      response?.data?.user ||
      response?.data?.customer ||
      response?.data ||
      response?.customer;

    if (response?.token) {
      await storage.setItem('auth_token', response.token);
      if (userObj && typeof userObj === 'object') {
        await storage.setItem('auth_user', JSON.stringify(userObj));
      }
      return response;
    }

    // Auto-login fallback if backend registration creates account without directly returning token
    const loginIdentifier = data.email || data.phone || data.name;
    if (loginIdentifier && data.password) {
      try {
        const loginRes = await this.login({
          emailOrPhone: loginIdentifier,
          password: data.password,
        });
        if (loginRes?.token) {
          return {
            success: true,
            token: loginRes.token,
            user: loginRes.user || userObj || response?.user,
            message: response?.message,
          };
        }
      } catch (loginErr) {
        console.warn('[authService] Auto-login fallback error:', loginErr);
      }
    }

    return response;
  },

  /**
   * Fetch current authenticated user profile (/api/ecommerce/auth/me)
   */
  async getCurrentUser(): Promise<any> {
    const token = await storage.getItem('auth_token');
    if (!token) return null;

    try {
      const response = await apiRequest<any>(API_ENDPOINTS.AUTH.ME, {
        method: 'GET',
        requiresAuth: true,
      });
      return (
        response?.user ||
        response?.data?.user ||
        response?.data?.customer ||
        response?.data ||
        response?.customer ||
        response
      );
    } catch (e) {
      console.warn('[authService] Could not fetch current user:', e);
      return null;
    }
  },

  /**
   * Terminate session on server and clear local tokens
   */
  async logout(tokenOverride?: string): Promise<void> {
    const token = tokenOverride || (await storage.getItem('auth_token'));
    try {
      await apiRequest(API_ENDPOINTS.AUTH.LOGOUT, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        requiresAuth: true,
      });
    } catch (e) {
      // Ignore network errors when logging out
    } finally {
      storage.removeItemSync('auth_token');
      storage.removeItemSync('auth_user');
      storage.removeItemSync('jadubazar_is_logged_in');
      storage.removeItemSync('jadubazar_user_profile');
      await storage.removeItem('auth_token');
      await storage.removeItem('auth_user');
      await storage.removeItem('jadubazar_is_logged_in');
      await storage.removeItem('jadubazar_user_profile');
    }
  },

  /**
   * Health and Database connection check (/api/ecommerce/connection)
   * Requires: x-api-secret
   */
  async checkConnection(): Promise<{ success: boolean; message?: string; [key: string]: any }> {
    return apiRequest(API_ENDPOINTS.CONNECTION, {
      method: 'GET',
      requiresAuth: false,
    });
  },

  /**
   * Change user password (/api/ecommerce/auth/change-password)
   * Requires: x-api-secret + Bearer Token
   */
  async changePassword(data: {
    currentPassword?: string;
    oldPassword?: string;
    newPassword: string;
    confirmPassword?: string;
  }): Promise<{ success: boolean; message?: string }> {
    const payload = {
      currentPassword: data.currentPassword || data.oldPassword,
      oldPassword: data.oldPassword || data.currentPassword,
      newPassword: data.newPassword,
    };
    return apiRequest(API_ENDPOINTS.AUTH.CHANGE_PASSWORD, {
      method: 'POST',
      body: payload,
      requiresAuth: true,
    });
  },

  /**
   * Request password reset OTP/email (/api/ecommerce/auth/forgetpassword)
   * Requires: x-api-secret
   */
  async forgotPassword(emailOrPhone: string): Promise<{ success: boolean; message?: string }> {
    const raw = emailOrPhone.trim();
    const isEmail = raw.includes('@');
    const payload = {
      emailOrPhone: raw,
      email: isEmail ? raw : undefined,
      phone: !isEmail ? raw : undefined,
    };
    return apiRequest(API_ENDPOINTS.AUTH.FORGOT_PASSWORD, {
      method: 'POST',
      body: payload,
      requiresAuth: false,
    });
  },

  /**
   * Set new password using token/OTP (/api/ecommerce/auth/resetpassword)
   * Requires: x-api-secret
   */
  async resetPassword(data: {
    code?: string;
    token?: string;
    otp?: string;
    newPassword: string;
    emailOrPhone?: string;
  }): Promise<{ success: boolean; message?: string }> {
    const payload = {
      code: data.code || data.token || data.otp,
      token: data.token || data.code || data.otp,
      otp: data.otp || data.code || data.token,
      newPassword: data.newPassword,
      emailOrPhone: data.emailOrPhone,
    };
    return apiRequest(API_ENDPOINTS.AUTH.RESET_PASSWORD, {
      method: 'POST',
      body: payload,
      requiresAuth: false,
    });
  },

  /**
   * Helper to format backend user data into app's UserProfile
   * Accepts optional fallback fields so user-entered data is never lost.
   */
  formatUserProfile(rawInput: any, fallback?: Partial<UserProfile>): Partial<UserProfile> {
    if (!rawInput && !fallback) return {};

    // Unwrap nested user object if present
    const raw =
      rawInput?.user ||
      rawInput?.data?.user ||
      rawInput?.data?.customer ||
      rawInput?.customer ||
      rawInput?.client ||
      rawInput?.data ||
      rawInput ||
      {};

    const extractedName =
      raw.name ||
      raw.fullName ||
      raw.full_name ||
      raw.clientName ||
      raw.client_name ||
      raw.customerName ||
      raw.customer_name ||
      raw.contactPerson ||
      raw.contact_person ||
      raw.displayName ||
      raw.display_name ||
      (raw.first_name ? `${raw.first_name} ${raw.last_name || ''}`.trim() : undefined) ||
      (raw.firstName ? `${raw.firstName} ${raw.lastName || ''}`.trim() : undefined) ||
      (raw.username && !raw.username.includes('@') && !/^\d+$/.test(raw.username) ? raw.username : undefined);

    const finalName =
      (extractedName && extractedName !== 'User')
        ? extractedName
        : (fallback?.name && fallback.name !== 'User')
        ? fallback.name
        : (fallback?.email ? fallback.email.split('@')[0] : 'User');

    const computedFirstName =
      raw.firstName ||
      (extractedName && extractedName !== 'User' ? extractedName.trim().split(' ')[0] : undefined) ||
      fallback?.firstName ||
      (finalName && finalName !== 'User' ? finalName.trim().split(' ')[0] : 'User');

    const extractedEmail =
      raw.email ||
      raw.emailAddress ||
      raw.email_address ||
      raw.userEmail ||
      raw.user_email ||
      raw.contactEmail ||
      (raw.username && raw.username.includes('@') ? raw.username : undefined) ||
      fallback?.email ||
      '';

    const extractedPhone =
      raw.phone ||
      raw.phoneNumber ||
      raw.phone_number ||
      raw.mobile ||
      raw.mobileNumber ||
      raw.mobile_number ||
      raw.contact ||
      raw.contactNumber ||
      raw.contact_no ||
      (raw.username && /^[+0-9\s-]+$/.test(raw.username) && raw.username.length >= 8 ? raw.username : undefined) ||
      fallback?.phone ||
      '';

    const extractedDob =
      raw.dateOfBirth ||
      raw.dob ||
      raw.birthDate ||
      raw.birth_date ||
      fallback?.dateOfBirth ||
      '';

    const extractedAvatar =
      raw.avatar ||
      raw.profileImage ||
      raw.profile_image ||
      raw.photoUrl ||
      fallback?.avatar;

    const extractedAddress =
      raw.address ||
      raw.addressLine ||
      raw.deliveryAddress ||
      raw.delivery_address ||
      raw.shippingAddress ||
      fallback?.address ||
      '';

    return {
      id: raw._id || raw.id || fallback?.id || `usr-${Date.now().toString().slice(-5)}`,
      name: finalName,
      firstName: computedFirstName,
      email: extractedEmail,
      phone: extractedPhone,
      dateOfBirth: extractedDob,
      avatar: extractedAvatar,
      address: extractedAddress,
      isVerified: true,
      savedAddressesCount: Array.isArray(raw.addresses)
        ? raw.addresses.length
        : fallback?.savedAddressesCount || 0,
    };
  },
};
