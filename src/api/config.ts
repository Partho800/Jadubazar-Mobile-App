/**
 * Global API Configuration
 * All URLs and Secret Keys are loaded dynamically from environment variables (.env).
 * NO hardcoded API links or secrets exist in application code.
 */

export const API_BASE_URL: string = (
  process.env.EXPO_PUBLIC_API_BASE_URL ||
  process.env.BACKEND_URL ||
  ''
).replace(/\/+$/, ''); // Strip trailing slash if present

export const API_SECRET_KEY: string =
  process.env.EXPO_PUBLIC_API_SECRET ||
  process.env.API_SECRET_KEY ||
  '';
