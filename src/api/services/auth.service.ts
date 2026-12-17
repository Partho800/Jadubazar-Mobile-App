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
      platform: 'mobile',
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
      platform: 'mobile',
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
      const response = await apiRequest<any>(`${API_ENDPOINTS.AUTH.ME}?platform=mobile`, {
        method: 'GET',
        requiresAuth: true,
      });
      return (
        response?.client ||
        response?.data?.client ||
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
   * Update authenticated user profile on backend (/api/ecommerce/auth/me)
   * Sends both camelCase and snake_case properties to ensure ERP compatibility.
   */
  async updateProfile(profileData: Partial<UserProfile> | Record<string, any>): Promise<any> {
    const token = await storage.getItem('auth_token');
    if (!token) {
      throw new Error('Not authenticated');
    }

    const payload: Record<string, any> = {};

    if (profileData.name !== undefined) {
      const trimmedName = String(profileData.name).trim();
      payload.name = trimmedName;
      payload.fullName = trimmedName;
      payload.full_name = trimmedName;
      payload.client_name = trimmedName;
    }
    if (profileData.email !== undefined) {
      const trimmedEmail = String(profileData.email).trim();
      payload.email = trimmedEmail;
      payload.email_address = trimmedEmail;
    }
    if (profileData.phone !== undefined) {
      const trimmedPhone = String(profileData.phone).trim();
      payload.phone = trimmedPhone;
      payload.phoneNumber = trimmedPhone;
      payload.phone_no = trimmedPhone;
      payload.mobile = trimmedPhone;
      payload.mobile_number = trimmedPhone;
      payload.contact_no = trimmedPhone;
    }
    if (profileData.dateOfBirth !== undefined) {
      const trimmedDob = String(profileData.dateOfBirth).trim();
      payload.dateOfBirth = trimmedDob;
      payload.date_of_birth = trimmedDob;
      payload.dob = trimmedDob;
      payload.birth_date = trimmedDob;
    }
    if (profileData.address !== undefined) {
      const trimmedAddr = String(profileData.address).trim();
      payload.address = trimmedAddr;
      payload.deliveryAddress = trimmedAddr;
      payload.delivery_address = trimmedAddr;
      payload.shippingAddress = trimmedAddr;
      payload.shipping_address = trimmedAddr;
    }
    if (profileData.avatar !== undefined) {
      payload.avatar = profileData.avatar;
      payload.profile_image = profileData.avatar;
      payload.profileImage = profileData.avatar;
      payload.image = profileData.avatar;
    }

    try {
      // Primary ERP endpoint: PUT /api/ecommerce/auth/me
      const response = await apiRequest<any>(API_ENDPOINTS.AUTH.ME, {
        method: 'PUT',
        body: payload,
        requiresAuth: true,
      });

      const serverUser =
        response?.client ||
        response?.data?.client ||
        response?.user ||
        response?.data?.user ||
        response?.data ||
        response;

      if (serverUser && typeof serverUser === 'object') {
        await storage.setItem('auth_user', JSON.stringify(serverUser));
      }
      return response;
    } catch (err: any) {
      // Fallback ERP endpoint: PUT /api/ecommerce/client/profile
      try {
        const fallbackRes = await apiRequest<any>('/client/profile', {
          method: 'PUT',
          body: payload,
          requiresAuth: true,
        });
        const serverUser =
          fallbackRes?.client ||
          fallbackRes?.data?.client ||
          fallbackRes?.user ||
          fallbackRes?.data?.user ||
          fallbackRes?.data ||
          fallbackRes;
        if (serverUser && typeof serverUser === 'object') {
          await storage.setItem('auth_user', JSON.stringify(serverUser));
        }
        return fallbackRes;
      } catch (fallbackErr) {
        console.warn('[authService] updateProfile error:', err);
        throw err;
      }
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

    // Deep unwrap nested user/client object if present
    let raw = rawInput;
    if (raw && typeof raw === 'object') {
      if (raw.client && typeof raw.client === 'object') {
        raw = raw.client;
      } else if (raw.data && typeof raw.data === 'object') {
        if (raw.data.client && typeof raw.data.client === 'object') raw = raw.data.client;
        else if (raw.data.user && typeof raw.data.user === 'object') raw = raw.data.user;
        else if (raw.data.customer && typeof raw.data.customer === 'object') raw = raw.data.customer;
        else raw = raw.data;
      } else if (raw.user && typeof raw.user === 'object') {
        raw = raw.user;
      } else if (raw.customer && typeof raw.customer === 'object') {
        raw = raw.customer;
      }
    }
    raw = raw || {};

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
      raw.phone_no ||
      raw.mobile ||
      raw.mobileNumber ||
      raw.mobile_number ||
      raw.mobile_no ||
      raw.contact ||
      raw.contactNumber ||
      raw.contact_no ||
      raw.contact_number ||
      raw.tel ||
      raw.telephone ||
      (raw.username && /^[+0-9\s-]+$/.test(raw.username) && raw.username.length >= 8 ? raw.username : undefined) ||
      fallback?.phone ||
      '';

    const rawDobValue =
      raw.dateOfBirth ||
      raw.date_of_birth ||
      raw.dob ||
      raw.birthDate ||
      raw.birth_date ||
      raw.birthday ||
      raw.birth_day ||
      raw.dateofbirth ||
      raw.DateOfBirth ||
      fallback?.dateOfBirth ||
      '';

    // If ISO date like 1998-05-12T00:00:00.000Z, strip the timestamp part
    const extractedDob =
      typeof rawDobValue === 'string' && rawDobValue.includes('T')
        ? rawDobValue.split('T')[0]
        : String(rawDobValue || '');

    const extractedAvatar =
      raw.avatar ||
      raw.profileImage ||
      raw.profile_image ||
      raw.photoUrl ||
      raw.photo_url ||
      raw.image ||
      raw.imageUrl ||
      raw.image_url ||
      fallback?.avatar;

    const extractedAddress =
      raw.address ||
      raw.addressLine ||
      raw.address_line ||
      raw.deliveryAddress ||
      raw.delivery_address ||
      raw.shippingAddress ||
      raw.shipping_address ||
      raw.street_address ||
      raw.present_address ||
      raw.permanent_address ||
      (Array.isArray(raw.addresses) && raw.addresses.length > 0
        ? (raw.addresses.find((a: any) => a.isDefault)?.addressLine ||
           raw.addresses[0]?.addressLine ||
           raw.addresses[0]?.address ||
           '')
        : '') ||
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
