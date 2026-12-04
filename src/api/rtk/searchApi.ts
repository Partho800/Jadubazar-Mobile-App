/**
 * Unified Global Search RTK Query Slice
 * Directly integrates GET /api/ecommerce/search with multi-vertical ERP inventory fallback.
 */

import { baseApi } from './baseApi';
import { API_ENDPOINTS } from '../endpoints';
import { resolveImageUrl } from '../config';
import { formatAmount } from '../../utils/formatPrice';
import { isProductOutOfStock } from '../../utils/stock';

export interface SearchProductItem {
  id: string;
  name: string;
  categoryKey: 'food' | 'grocery' | 'ecommerce' | 'pharmacy' | 'services';
  categoryLabel: string;
  price: number;
  priceFormatted: string;
  oldPriceFormatted?: string;
  imageUrl: string;
  rating: number;
  reviews: number;
  brand?: string;
  description: string;
  badge?: string;
  outOfStock?: boolean;
  rawItem?: any;
}

export interface SearchQueryParams {
  query: string;
  vertical?: 'ecommerce' | 'grocery' | 'food' | 'pharmacy' | 'services' | 'all';
  limit?: number;
}

function resolveVerticalKey(raw: any, fallbackKey: SearchProductItem['categoryKey']): SearchProductItem['categoryKey'] {
  const mode = String(
    raw?.businessType || raw?.mode || raw?.vertical || raw?.categoryKey || ''
  ).toLowerCase();
  const code = String(raw?.code || '').toUpperCase();
  if (mode.includes('groc') || code.startsWith('GROC-')) return 'grocery';
  if (mode.includes('food') || mode.includes('dish') || mode.includes('rest') || code.startsWith('FOOD-')) return 'food';
  if (mode.includes('phar') || mode.includes('med') || code.startsWith('PHAR-')) return 'pharmacy';
  if (mode.includes('serv') || code.startsWith('SERV-')) return 'services';
  if (mode.includes('ecom') || mode.includes('ret') || code.startsWith('ECOM-')) return 'ecommerce';
  return fallbackKey;
}

function normalizeVerticalItem(
  raw: any,
  defaultVertical: SearchProductItem['categoryKey']
): SearchProductItem {
  const catKey = resolveVerticalKey(raw, defaultVertical);
  const catLabel = catKey.toUpperCase();

  const name = raw?.name || raw?.title || raw?.titleBn || 'Product';
  const price = Number(raw?.price ?? raw?.salesPrice ?? 0);
  const oldPriceVal = raw?.prevPrice ?? raw?.oldPrice;
  const oldPriceFormatted = oldPriceVal ? `৳${formatAmount(oldPriceVal)}` : undefined;

  let rawImg =
    raw?.featuredImage ||
    raw?.image ||
    (Array.isArray(raw?.images) && raw?.images.length > 0 ? raw.images[0] : null) ||
    raw?.imageUrl ||
    '';

  const imageUrl = resolveImageUrl(rawImg);

  const rating = Number(raw?.rating || (4.5 + ((raw?.id?.charCodeAt?.(0) || 1) % 5) * 0.1).toFixed(1));
  const reviews = Number(raw?.reviewsCount || raw?.reviews || 25);

  let brand: string | undefined = undefined;
  if (catKey === 'food') {
    brand = raw?.restaurant?.name || raw?.restaurantName || (Array.isArray(raw?.cuisine) ? raw.cuisine[0] : 'Food Delivery');
  } else if (catKey === 'pharmacy') {
    brand = raw?.manufacturer || raw?.brand?.name || raw?.brand || raw?.dosageForm || 'Pharmacy';
  } else if (catKey === 'services') {
    brand = raw?.professionalInfo?.name || raw?.category || 'Expert Service';
  } else if (catKey === 'grocery') {
    brand = raw?.brand?.name || raw?.brand || raw?.origin || 'Jadu Grocery';
  } else {
    brand = raw?.brand?.name || raw?.brand || raw?.category?.name || 'Jadu Retail';
  }

  const description = raw?.description || '';
  const badge = raw?.badge || (raw?.discount ? `${raw.discount}% OFF` : undefined);

  return {
    id: String(raw?.id || Math.random()),
    name,
    categoryKey: catKey,
    categoryLabel: catLabel,
    price,
    priceFormatted: `৳${formatAmount(price)}`,
    oldPriceFormatted,
    imageUrl,
    rating,
    reviews,
    brand,
    description,
    badge,
    outOfStock: isProductOutOfStock(raw),
    rawItem: raw,
  };
}

export const searchApi = baseApi.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    searchGlobal: builder.query<SearchProductItem[], string | SearchQueryParams>({
      async queryFn(args, _queryApi, _extraOptions, fetchWithBQ) {
        const query = typeof args === 'string' ? args : args.query;
        const vertical = typeof args === 'string' ? 'all' : (args.vertical || 'all');
        const limit = typeof args === 'string' ? 30 : (args.limit || 30);
        const trimmed = (query || '').trim();

        if (!trimmed) {
          return { data: [] };
        }

        // 1. Attempt GET /api/ecommerce/search only when vertical === 'all'
        if (vertical === 'all') {
          try {
            const endpointUrl = API_ENDPOINTS.SEARCH.QUERY(trimmed, undefined);
            const searchRes = await fetchWithBQ(endpointUrl);

            if (searchRes.data && !searchRes.error) {
              const raw = searchRes.data as any;
              const items = Array.isArray(raw)
                ? raw
                : Array.isArray(raw?.products)
                ? raw.products
                : Array.isArray(raw?.data)
                ? raw.data
                : Array.isArray(raw?.results)
                ? raw.results
                : [];

              if (items.length > 0) {
                const mapped = items.map((it: any) =>
                  normalizeVerticalItem(it, 'ecommerce')
                );
                return { data: mapped };
              }
            }
          } catch {
            // Fall through to multi-vertical live query
          }
        }

        // 2. Concurrently query live ERP vertical endpoints
        try {
          const fetchTasks: Promise<{ vertical: SearchProductItem['categoryKey']; data: any[] }>[] = [];

          const queryVertical = async (
            url: string,
            vKey: SearchProductItem['categoryKey'],
            dataKey: 'products' | 'dishes' | 'services'
          ) => {
            try {
              const res = await fetchWithBQ(url);
              const dataObj = res.data as any;
              const items = Array.isArray(dataObj?.[dataKey])
                ? dataObj[dataKey]
                : Array.isArray(dataObj?.products)
                ? dataObj.products
                : Array.isArray(dataObj?.dishes)
                ? dataObj.dishes
                : Array.isArray(dataObj?.services)
                ? dataObj.services
                : Array.isArray(dataObj?.data)
                ? dataObj.data
                : Array.isArray(dataObj)
                ? dataObj
                : [];
              return { vertical: vKey, data: items };
            } catch {
              return { vertical: vKey, data: [] };
            }
          };

          if (vertical === 'all' || vertical === 'ecommerce') {
            fetchTasks.push(
              queryVertical(
                `${API_ENDPOINTS.CATALOG.RETAIL.PRODUCTS}?search=${encodeURIComponent(trimmed)}&limit=${limit}`,
                'ecommerce',
                'products'
              )
            );
          }

          if (vertical === 'all' || vertical === 'grocery') {
            fetchTasks.push(
              queryVertical(
                `${API_ENDPOINTS.CATALOG.GROCERY.PRODUCTS}?search=${encodeURIComponent(trimmed)}&limit=${limit}`,
                'grocery',
                'products'
              )
            );
          }

          if (vertical === 'all' || vertical === 'food') {
            fetchTasks.push(
              queryVertical(
                `${API_ENDPOINTS.CATALOG.FOOD.DISHES}?search=${encodeURIComponent(trimmed)}&limit=${limit}`,
                'food',
                'dishes'
              )
            );
          }

          if (vertical === 'all' || vertical === 'pharmacy') {
            fetchTasks.push(
              queryVertical(
                `${API_ENDPOINTS.CATALOG.PHARMACY.PRODUCTS}?search=${encodeURIComponent(trimmed)}&limit=${limit}`,
                'pharmacy',
                'products'
              )
            );
          }

          if (vertical === 'all' || vertical === 'services') {
            fetchTasks.push(
              queryVertical(
                `${API_ENDPOINTS.CATALOG.SERVICES.SERVICES}?search=${encodeURIComponent(trimmed)}&limit=${limit}`,
                'services',
                'services'
              )
            );
          }

          const resolved = await Promise.all(fetchTasks);
          const combined: SearchProductItem[] = [];
          const seen = new Set<string>();

          resolved.forEach(({ vertical: vKey, data }) => {
            if (Array.isArray(data)) {
              data.forEach((raw) => {
                const item = normalizeVerticalItem(raw, vKey);
                if (item && !seen.has(item.id)) {
                  seen.add(item.id);
                  combined.push(item);
                }
              });
            }
          });

          return { data: combined };
        } catch (error: any) {
          return {
            error: {
              status: 'CUSTOM_ERROR',
              error: error?.message || 'Search execution failed',
            },
          };
        }
      },
    }),
  }),
});

export const { useSearchGlobalQuery, useLazySearchGlobalQuery } = searchApi;
