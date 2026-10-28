/**
 * Customer Wishlist Management RTK Query Endpoints
 * Directly implements GET, POST, DELETE /api/ecommerce/client/wishlist
 */

import { baseApi } from './baseApi';
import { API_ENDPOINTS } from '../endpoints';
import { resolveImageUrl } from '../config';
import { storage } from '../../storage/storage';

export interface WishlistItem {
  id: string;
  name: string;
  price: number;
  image: string;
  inStock: boolean;
  category?: string;
}

function normalizeWishlistItem(raw: any): WishlistItem {
  const id = String(
    raw?.id ||
    raw?._id ||
    raw?.productId ||
    raw?.product_id ||
    `wish-${Date.now()}`
  );

  const name = String(
    raw?.name ||
    raw?.title ||
    raw?.product?.name ||
    raw?.product?.title ||
    'Saved Item'
  );

  const rawPrice =
    raw?.price ??
    raw?.salesPrice ??
    raw?.product?.price ??
    raw?.product?.salesPrice ??
    0;
  const price =
    typeof rawPrice === 'number'
      ? rawPrice
      : parseFloat(String(rawPrice).replace(/[^0-9.]/g, '')) || 0;

  const rawImage =
    raw?.image ||
    raw?.imageUrl ||
    raw?.featuredImage ||
    raw?.product?.image ||
    raw?.product?.imageUrl ||
    raw?.product?.featuredImage ||
    '';

  const inStock = Boolean(
    raw?.inStock !== undefined
      ? raw.inStock
      : raw?.product?.inStock !== undefined
      ? raw.product.inStock
      : !raw?.outOfStock
  );

  return {
    id,
    name,
    price,
    image: resolveImageUrl(rawImage),
    inStock,
    category: raw?.category || raw?.product?.category,
  };
}

export const wishlistApi = baseApi.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    getWishlist: builder.query<WishlistItem[], void>({
      async queryFn(_arg, _queryApi, _extraOptions, fetchWithBQ) {
        // 1. Attempt live backend GET /api/ecommerce/client/wishlist
        try {
          const res = await fetchWithBQ({
            url: API_ENDPOINTS.WISHLIST.BASE,
            method: 'GET',
          });

          if (res.data && !res.error) {
            const raw = res.data as any;
            const list = Array.isArray(raw)
              ? raw
              : Array.isArray(raw?.wishlist)
              ? raw.wishlist
              : Array.isArray(raw?.items)
              ? raw.items
              : Array.isArray(raw?.data)
              ? raw.data
              : Array.isArray(raw?.products)
              ? raw.products
              : [];

            const normalized = list.map(normalizeWishlistItem);
            await storage.setItem('wishlist_items', JSON.stringify(normalized));
            return { data: normalized };
          }
        } catch {
          // Fall through to local storage
        }

        // 2. Offline / local storage fallback
        try {
          const saved = await storage.getItem('wishlist_items');
          const items: WishlistItem[] = saved ? JSON.parse(saved) : [];
          return { data: items.map(normalizeWishlistItem) };
        } catch {
          return { data: [] };
        }
      },
      providesTags: ['Wishlist'],
    }),

    addToWishlist: builder.mutation<WishlistItem, WishlistItem>({
      async queryFn(item, _queryApi, _extraOptions, fetchWithBQ) {
        const normalized = normalizeWishlistItem(item);

        // 1. Update local storage
        try {
          const saved = await storage.getItem('wishlist_items');
          const current: WishlistItem[] = saved ? JSON.parse(saved) : [];
          if (!current.some((i) => i.id === normalized.id)) {
            current.push(normalized);
            await storage.setItem('wishlist_items', JSON.stringify(current));
          }
        } catch {}

        // 2. Hit backend POST /api/ecommerce/client/wishlist
        try {
          await fetchWithBQ({
            url: API_ENDPOINTS.WISHLIST.BASE,
            method: 'POST',
            body: {
              productId: normalized.id,
              product_id: normalized.id,
              name: normalized.name,
              price: normalized.price,
              image: normalized.image,
              inStock: normalized.inStock,
            },
          });
        } catch {}

        return { data: normalized };
      },
      invalidatesTags: ['Wishlist'],
    }),

    removeFromWishlist: builder.mutation<boolean, string>({
      async queryFn(id, _queryApi, _extraOptions, fetchWithBQ) {
        // 1. Update local storage
        try {
          const saved = await storage.getItem('wishlist_items');
          const current: WishlistItem[] = saved ? JSON.parse(saved) : [];
          const updated = current.filter((i) => i.id !== id);
          await storage.setItem('wishlist_items', JSON.stringify(updated));
        } catch {}

        // 2. Hit backend DELETE /api/ecommerce/client/wishlist/:id
        try {
          await fetchWithBQ({
            url: API_ENDPOINTS.WISHLIST.BY_ID(id),
            method: 'DELETE',
            body: { productId: id, id },
          });
        } catch {
          // Also try DELETE /client/wishlist with body
          try {
            await fetchWithBQ({
              url: API_ENDPOINTS.WISHLIST.BASE,
              method: 'DELETE',
              body: { productId: id, id },
            });
          } catch {}
        }

        return { data: true };
      },
      invalidatesTags: ['Wishlist'],
    }),

    clearWishlist: builder.mutation<boolean, void>({
      async queryFn(_arg, _queryApi, _extraOptions, fetchWithBQ) {
        // 1. Clear local storage
        try {
          await storage.setItem('wishlist_items', JSON.stringify([]));
        } catch {}

        // 2. Hit backend DELETE /api/ecommerce/client/wishlist
        try {
          await fetchWithBQ({
            url: API_ENDPOINTS.WISHLIST.BASE,
            method: 'DELETE',
          });
        } catch {}

        return { data: true };
      },
      invalidatesTags: ['Wishlist'],
    }),
  }),
});

export const {
  useGetWishlistQuery,
  useAddToWishlistMutation,
  useRemoveFromWishlistMutation,
  useClearWishlistMutation,
} = wishlistApi;
