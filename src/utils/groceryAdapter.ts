/**
 * Grocery Product & Category Data Adapter
 * Safely maps ERP backend API entities to Grocery UI component data models.
 */

import { resolveImageUrl } from '../api/config';

export interface GroceryMappedProduct {
  id: string;
  brand: string;
  title: string;
  imageUrl: string;
  discountText?: string;
  weight: string;
  rating: number;
  reviewsCount: number;
  oldPrice?: number;
  price: number;
  category?: string;
  variants?: Array<{
    weight: string;
    price: number;
    oldPrice?: number;
  }>;
}

export function safeString(val: any, fallback = ''): string {
  if (val === null || val === undefined) return fallback;
  if (typeof val === 'string') return val;
  if (typeof val === 'number') return String(val);
  if (typeof val === 'object') {
    if (val.name) return String(val.name);
    if (val.title) return String(val.title);
    if (val.symbol) return String(val.symbol);
    if (val.details) return String(val.details);
  }
  return fallback;
}

export function mapGroceryProduct(item: any, isBengali = false): GroceryMappedProduct | null {
  if (!item) return null;

  const id = safeString(item.id || item._id || item.slug || Math.random().toString());
  
  // Title with Bengali support
  const title = isBengali && item.titleBn
    ? safeString(item.titleBn)
    : safeString(item.name || item.title || item.titleBn, 'Grocery Product');

  // Brand / Origin
  const brand = safeString(item.brand?.name || item.brand || item.origin, 'Jadu Fresh');

  // Resolved Image
  const rawImage = item.featuredImage || item.image || (Array.isArray(item.images) && item.images[0]) || item.imageUrl || '';
  const imageUrl = resolveImageUrl(rawImage);

  // Price & Old Price
  const price = Number(item.price ?? item.salesPrice ?? 0);
  const rawOldPrice = item.prevPrice ?? item.oldPrice ?? null;
  const oldPrice = rawOldPrice !== null && Number(rawOldPrice) > price ? Number(rawOldPrice) : undefined;

  // Discount text
  const discountText = safeString(
    item.badge || item.discountBadge || (item.discount ? `${item.discount}% OFF` : '')
  ) || undefined;

  // Weight
  let weight = '1 pc';
  if (typeof item.weight === 'string' && item.weight) {
    weight = item.weight;
  } else if (item.unit && typeof item.unit === 'object' && item.unit.symbol) {
    weight = safeString(item.unit.symbol);
  } else if (item.unit && typeof item.unit === 'string') {
    weight = item.unit;
  }

  // Rating & Review count
  const rating = Number(item.rating || 4.8);
  const reviewsCount = Number(item.reviewsCount || item.reviewCount || 24);

  // Category
  const category = typeof item.category === 'object'
    ? safeString(item.category?.slug || item.category?.name)
    : safeString(item.category);

  // Variants
  const variants = Array.isArray(item.variants) && item.variants.length > 0
    ? item.variants.map((v: any) => ({
        weight: safeString(v.weight, weight),
        price: Number(v.price ?? price),
        oldPrice: v.oldPrice ? Number(v.oldPrice) : oldPrice,
      }))
    : [{ weight, price, oldPrice }];

  return {
    id,
    brand,
    title,
    imageUrl,
    discountText,
    weight,
    rating,
    reviewsCount,
    oldPrice,
    price,
    category,
    variants,
  };
}

export function mapGroceryProducts(list: any[] | any | undefined | null, isBengali = false): GroceryMappedProduct[] {
  if (!list) return [];
  const actualList: any[] = Array.isArray(list)
    ? list
    : Array.isArray(list?.items)
    ? list.items
    : Array.isArray(list?.products)
    ? list.products
    : Array.isArray(list?.data)
    ? list.data
    : [];

  return actualList
    .map((item) => mapGroceryProduct(item, isBengali))
    .filter((item): item is GroceryMappedProduct => item !== null);
}
