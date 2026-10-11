/**
 * Native Zero-Dependency HTTP Client
 * Uses native fetch() and resolves Base URL and Secret Key strictly from .env via config.ts.
 * NO hardcoded URLs or keys exist in this file.
 */

import { API_BASE_URL, API_SECRET_KEY } from './config';
import { storage } from '../storage/storage';

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  headers?: Record<string, string>;
  body?: any;
  requiresAuth?: boolean;
}

export async function apiRequest<T = any>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<T> {
  const { method = 'GET', headers = {}, body, requiresAuth = false } = options;

  if (!API_BASE_URL) {
    throw new Error(
      'API Base URL is missing from environment. Metro server needs to be restarted after adding .env: Please press Ctrl+C in your terminal and run "npm run dev" again.'
    );
  }

  const resolvedHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    ...headers,
  };

  // 1. Attach Backend Mandatory x-api-secret Header from .env
  if (API_SECRET_KEY) {
    resolvedHeaders['x-api-secret'] = API_SECRET_KEY;
  }

  // 2. Attach Authorization Token if required or available
  const token = await storage.getItem('auth_token');
  if (token && (requiresAuth || requiresAuth !== false)) {
    resolvedHeaders['Authorization'] = `Bearer ${token}`;
  }

  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const fullUrl = `${API_BASE_URL}${cleanEndpoint}`;

  console.log(`[API Request] ${method} ${fullUrl}`);

  try {
    const fetchOptions: RequestInit = {
      method,
      headers: resolvedHeaders,
      credentials: 'omit',
    };

    if (body !== undefined && method !== 'GET') {
      fetchOptions.body = typeof body === 'string' ? body : JSON.stringify(body);
    }

    const response = await fetch(fullUrl, fetchOptions);

    // 3. Handle 401 Unauthorized (Session Expired)
    if (response.status === 401) {
      console.warn('[API] 401 Unauthorized - Purging saved session token');
      await storage.removeItem('auth_token');
      await storage.removeItem('auth_user');
      await storage.removeItem('jadubazar_is_logged_in');
    }

    const data = await response.json().catch(() => null);

    // 4. Handle error states from HTTP status or backend response body
    if (!response.ok) {
      const errorMsg =
        data?.error ||
        data?.message ||
        data?.msg ||
        `HTTP ${response.status}: ${response.statusText || 'Request failed'}`;
      throw new Error(errorMsg);
    }

    // Backend ERP returns { success: false, error: "..." } with 200 OK in some cases
    if (data && typeof data === 'object' && data.success === false) {
      const errorMsg = data.error || data.message || data.msg || 'Request failed';
      throw new Error(errorMsg);
    }

    return data as T;
  } catch (error: any) {
    console.error(`[API Error] ${method} ${fullUrl}:`, error.message);
    if (
      error.name === 'TypeError' &&
      (error.message.includes('Network request failed') ||
        error.message.includes('Failed to fetch'))
    ) {
      throw new Error(
        `Cannot connect to backend server (${fullUrl}). Please verify your internet connection and check if the dev server was restarted after changing .env.`
      );
    }
    throw error;
  }
}
