/**
 * Global API Configuration
 * All URLs and Secret Keys are loaded dynamically from environment variables (.env).
 * NO hardcoded API links or secrets exist in application code.
 */

export const API_BASE_URL: string = (
  process.env.EXPO_PUBLIC_API_BASE_URL ||
  process.env.NEXT_PUBLIC_BACKEND_URL ||
  process.env.BACKEND_URL ||
  ''
).replace(/\/+$/, ''); // Strip trailing slash if present

export const API_SECRET_KEY: string =
  process.env.EXPO_PUBLIC_API_SECRET ||
  process.env.API_SECRET_KEY ||
  '';

export const WS_BASE_URL: string =
  process.env.EXPO_PUBLIC_WS_URL ||
  (API_BASE_URL
    ? API_BASE_URL.replace(/^http/i, 'ws').replace(/\/api\/ecommerce\/?$/i, '') + '/ws'
    : '');

/**
 * Resolves local/relative image URLs dynamically using API_BASE_URL from .env
 * Zero hardcoded domain strings.
 */
export function resolveImageUrl(url: any): string {
  if (!url) return '';
  const uri = typeof url === 'string' ? url : url.uri || '';
  if (!uri || typeof uri !== 'string') return '';

  // Clean root domain strictly derived from .env variables (strips /api/ecommerce and trailing slashes)
  const baseFromEnv = (
    API_BASE_URL ||
    process.env.EXPO_PUBLIC_API_BASE_URL ||
    process.env.NEXT_PUBLIC_BACKEND_URL ||
    process.env.BACKEND_URL ||
    ''
  ).replace(/\/+$/, '');

  const apiDomain = baseFromEnv
    .replace(/\/api\/ecommerce\/?$/, '')
    .replace(/\/+$/, '');

  // 1. ERP uploaded files (/api/files/... or /uploads/...)
  if (uri.includes('/api/files/')) {
    const filePath = uri.slice(uri.indexOf('/api/files/'));
    return apiDomain ? `${apiDomain}${filePath}` : uri;
  }

  if (uri.includes('/uploads/')) {
    const filePath = uri.slice(uri.indexOf('/uploads/'));
    return apiDomain ? `${apiDomain}${filePath}` : uri;
  }

  // 3. Other localhost or local IP URLs
  if (
    uri.includes('localhost:3000') ||
    uri.includes('127.0.0.1:3000') ||
    uri.includes('10.0.2.2:3000')
  ) {
    if (!apiDomain) return uri;
    return uri
      .replace(/https?:\/\/localhost:3000/g, apiDomain)
      .replace(/https?:\/\/127\.0\.0\.1:3000/g, apiDomain)
      .replace(/https?:\/\/10\.0\.2\.2:3000/g, apiDomain);
  }

  // 4. Relative paths
  if (uri.startsWith('/')) {
    return apiDomain ? `${apiDomain}${uri}` : uri;
  }

  return uri;
}
