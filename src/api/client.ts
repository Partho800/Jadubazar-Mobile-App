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

  const baseUrl = (
    API_BASE_URL ||
    process.env.EXPO_PUBLIC_API_BASE_URL ||
    process.env.NEXT_PUBLIC_BACKEND_URL ||
    process.env.BACKEND_URL ||
    ''
  ).replace(/\/+$/, '');

  if (!baseUrl) {
    throw new Error(
      'API Base URL is missing from environment. Please verify your .env file.'
    );
  }

  const resolvedHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    ...headers,
  };

  // 1. Attach Backend Mandatory x-api-secret Header from .env
  const secretKey =
    API_SECRET_KEY ||
    process.env.EXPO_PUBLIC_API_SECRET ||
    process.env.API_SECRET_KEY;
  if (secretKey) {
    resolvedHeaders['x-api-secret'] = secretKey;
  }

  // 2. Attach Authorization Token if customer is logged in
  const token = await storage.getItem('auth_token');
  if (token) {
    resolvedHeaders['Authorization'] = `Bearer ${token}`;
  }

  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const normalizedBase = baseUrl.endsWith('/api/ecommerce')
    ? baseUrl
    : `${baseUrl}/api/ecommerce`;
  const finalPath = cleanEndpoint.startsWith('/api/ecommerce')
    ? cleanEndpoint.slice('/api/ecommerce'.length)
    : cleanEndpoint;
  const fullUrl = `${normalizedBase}${finalPath.startsWith('/') ? finalPath : `/${finalPath}`}`;

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 12000);

    const fetchOptions: RequestInit = {
      method,
      headers: resolvedHeaders,
      signal: controller.signal,
    };

    if (body !== undefined && method !== 'GET') {
      const isFormData =
        body instanceof FormData ||
        (body && typeof body === 'object' && body.constructor && body.constructor.name === 'FormData') ||
        (body && typeof (body as any).append === 'function');

      if (isFormData) {
        delete resolvedHeaders['Content-Type'];
        fetchOptions.body = body;
      } else {
        fetchOptions.body = typeof body === 'string' ? body : JSON.stringify(body);
      }
    }

    let response: Response;
    try {
      response = await fetch(fullUrl, fetchOptions);
    } finally {
      clearTimeout(timeoutId);
    }

    // 3. Handle 401 Unauthorized
    if (response.status === 401) {
      if (!cleanEndpoint.includes('/auth/login') && !cleanEndpoint.includes('/auth/registration')) {
        console.warn('[API] 401 Unauthorized - Purging saved session token');
        await storage.removeItem('auth_token');
        await storage.removeItem('auth_user');
        await storage.removeItem('jadubazar_is_logged_in');
      }
    }

    const data = await response.json().catch(() => null);

    // 4. Handle error states from HTTP status or backend response body
    if (!response.ok) {
      const errorMsg =
        data?.error ||
        data?.message ||
        data?.msg ||
        (response.status === 401
          ? 'Invalid email/phone or password'
          : `HTTP ${response.status}: ${response.statusText || 'Request failed'}`);
      throw new Error(typeof errorMsg === 'string' ? errorMsg : JSON.stringify(errorMsg));
    }

    // Backend ERP returns error in body even with 200 OK
    if (data && typeof data === 'object') {
      if (
        data.success === false ||
        data.status === 'error' ||
        data.status === 'failed' ||
        data.status === false
      ) {
        const errorMsg = data.error || data.message || data.msg || 'Request failed';
        throw new Error(typeof errorMsg === 'string' ? errorMsg : JSON.stringify(errorMsg));
      }
      if (data.error && !data.token) {
        throw new Error(typeof data.error === 'string' ? data.error : JSON.stringify(data.error));
      }
    }

    return data as T;
  } catch (error: any) {
    if (
      error.name === 'TypeError' &&
      (error.message.includes('Network request failed') ||
        error.message.includes('Failed to fetch'))
    ) {
      throw new Error(
        'Cannot connect to backend server. Please verify your Wi-Fi/Internet connection and .env API URL.'
      );
    }
    throw error;
  }
}
