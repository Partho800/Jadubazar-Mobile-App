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

/**
 * Resolves local/relative image URLs dynamically using API_BASE_URL from .env
 * Zero hardcoded domain strings.
 */
export function resolveImageUrl(url: any): string {
  if (!url) return '';
  const uri = typeof url === 'string' ? url : url.uri || '';
  if (!uri || typeof uri !== 'string') return '';
  if (uri.includes('localhost:3000') && API_BASE_URL) {
    return uri.replace(/https?:\/\/localhost:3000/g, API_BASE_URL);
  }
  if (uri.startsWith('/') && API_BASE_URL) {
    return `${API_BASE_URL}${uri}`;
  }
  return uri;
}
