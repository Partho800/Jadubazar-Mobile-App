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
  message?: string;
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

    if (response?.token) {
      await storage.setItem('auth_token', response.token);
      if (response.user) {
        await storage.setItem('auth_user', JSON.stringify(response.user));
      }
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

    if (response?.token) {
      await storage.setItem('auth_token', response.token);
      if (response.user) {
        await storage.setItem('auth_user', JSON.stringify(response.user));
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
            user: loginRes.user || response?.user,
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
      return response?.user || response;
    } catch (e) {
      console.warn('[authService] Could not fetch current user:', e);
      return null;
    }
  },

  /**
   * Terminate session on server and clear local tokens
   */
  async logout(): Promise<void> {
    try {
      await apiRequest(API_ENDPOINTS.AUTH.LOGOUT, {
        method: 'POST',
        requiresAuth: true,
      });
    } catch (e) {
      // Ignore network errors when logging out
    } finally {
      await storage.removeItem('auth_token');
      await storage.removeItem('auth_user');
      await storage.removeItem('jadubazar_is_logged_in');
      await storage.removeItem('jadubazar_user_profile');
    }
  },

  /**
   * Helper to format backend user data into app's UserProfile
   */
  formatUserProfile(rawUser: any): Partial<UserProfile> {
    if (!rawUser) return {};
    const fullName = rawUser.name || rawUser.fullName || rawUser.username || 'User';
    const computedFirstName =
      rawUser.firstName || fullName.trim().split(' ')[0] || fullName;

    return {
      id: rawUser._id || rawUser.id || `usr-${Date.now().toString().slice(-5)}`,
      name: fullName,
      firstName: computedFirstName,
      email: rawUser.email || '',
      phone: rawUser.phone || '',
      dateOfBirth: rawUser.dateOfBirth || '',
      avatar: rawUser.avatar || rawUser.profileImage,
      address: rawUser.address || '',
      isVerified: true,
      savedAddressesCount: Array.isArray(rawUser.addresses) ? rawUser.addresses.length : 0,
    };
  },
};
