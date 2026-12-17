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

const API_DOMAIN: string = API_BASE_URL
  .replace(/\/api\/ecommerce-app\/?$/i, '')
  .replace(/\/api\/ecommerce\/?$/i, '')
  .replace(/\/+$/, '');

export const CALL_SOCKET_URL: string = (
  process.env.EXPO_PUBLIC_CALL_SOCKET_URL ||
  process.env.EXPO_PUBLIC_SOCKET_URL ||
  API_DOMAIN
).replace(/\/+$/, '');

export const ICE_SERVERS_URL: string = API_DOMAIN
  ? `${API_DOMAIN}/api/support/webrtc/ice-servers`
  : '';

/**
 * Resolves local/relative image URLs dynamically using API_BASE_URL from .env
 * Zero hardcoded domain strings.
 */
export function resolveImageUrl(url: any): string {
  if (!url) return '';
  if (Array.isArray(url)) {
    return url.length > 0 ? resolveImageUrl(url[0]) : '';
  }
  const rawUri =
    typeof url === 'string'
      ? url
      : url.uri || url.url || url.src || url.path || url.image || url.imageUrl || url.featuredImage || '';
  if (!rawUri || typeof rawUri !== 'string') return '';
  const uri = rawUri.trim();
  if (!uri) return '';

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

  // 4. Relative paths (with or without leading slash)
  if (uri.startsWith('/')) {
    return apiDomain ? `${apiDomain}${uri}` : uri;
  }

  if (!/^https?:\/\//i.test(uri) && !/^data:/i.test(uri) && !/^file:/i.test(uri)) {
    return apiDomain ? `${apiDomain}/${uri}` : uri;
  }

  return uri;
}

/**
 * Extracts and resolves the product image URL from an order item (and optional parent order fallback),
 * checking all ERP product & order-item shapes (featuredImage, images[0], image, imageUrl, thumbnail, etc.).
 */
export function extractItemImage(item: any, order?: any): string {
  const candidates = [
    item?.image,
    item?.imageUrl,
    item?.featuredImage,
    item?.productImage,
    item?.productImageUrl,
    item?.product_image,
    item?.thumbnail,
    item?.coverImage,
    item?.img,
    item?.photo,
    item?.picture,
    item?.mediaUrl,
    Array.isArray(item?.images) ? item.images[0] : undefined,
    item?.product?.featuredImage,
    item?.product?.image,
    item?.product?.imageUrl,
    item?.product?.thumbnail,
    item?.product?.coverImage,
    Array.isArray(item?.product?.images) ? item.product.images[0] : undefined,
    item?.item?.featuredImage,
    item?.item?.image,
    item?.item?.imageUrl,
    Array.isArray(item?.item?.images) ? item.item.images[0] : undefined,
    item?.variant?.image,
    item?.variant?.imageUrl,
    item?.variant?.featuredImage,
    Array.isArray(item?.variant?.images) ? item.variant.images[0] : undefined,
    order?.featuredImage,
    order?.image,
    order?.imageUrl,
    order?.thumbnail,
    Array.isArray(order?.images) ? order.images[0] : undefined,
  ];

  for (const c of candidates) {
    const resolved = resolveImageUrl(c);
    if (resolved) return resolved;
  }
  return '';
}
