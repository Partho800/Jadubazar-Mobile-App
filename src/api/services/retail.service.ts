/**
 * Retail Storefront Service
 * Connects to live ERP Retail endpoints under /api/ecommerce/retail/*
 * Zero external libraries (uses native fetch via apiRequest).
 */

import { apiRequest } from '../client';
import { API_ENDPOINTS } from '../endpoints';
import { resolveImageUrl } from '../config';
import { storage } from '../../storage/storage';

export { resolveImageUrl };

export interface RetailProductFilter {
  page?: number;
  limit?: number;
  category?: string;
  brand?: string;
  search?: string;
  minPrice?: number;
  maxPrice?: number;
  sortBy?: 'price_asc' | 'price_desc' | 'popular' | 'newest' | 'rating' | string;
  inStock?: boolean;
  [key: string]: any;
}

export interface RetailHomeResponse {
  success: boolean;
  banner?: {
    badge?: string;
    badgeBn?: string;
    title?: string;
    titleBn?: string;
    subtitle?: string;
    subtitleBn?: string;
    ctaPrimary?: { label: string; labelBn: string; link: string };
    ctaSecondary?: { label: string; labelBn: string; link: string };
    reviewsScore?: number;
    reviewsCount?: string;
    reviewsCountBn?: string;
    bgImage?: string;
    showPromoBadge?: boolean;
    promoBadgePrefix?: string;
    promoBadgeValue?: string;
    promoBadgeSuffix?: string;
    [key: string]: any;
  };
  flashDeals?: {
    items: any[];
    discountUpTo?: number;
    title?: string;
    titleBn?: string;
    countdown?: {
      days?: number;
      hours?: number;
      minutes?: number;
      seconds?: number;
      endsAt?: string;
    };
    [key: string]: any;
  };
  categories?: any[];
  gadgets?: any[];
  newArrivals?: any[];
  fashion?: any[];
  topBanner?: {
    banner1?: any;
    banner2?: any;
  };
  beauty?: any[];
  bestSellers?: any[];
  accessories?: any[];
  homeDecoration?: any[];
  [key: string]: any;
}

export interface RetailProductsResponse {
  success: boolean;
  products: any[];
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  [key: string]: any;
}

export interface RetailProductDetailResponse {
  success: boolean;
  product?: any;
  relatedProducts?: any[];
  [key: string]: any;
}

export interface RetailCategoriesResponse {
  success: boolean;
  categories: any[];
  [key: string]: any;
}

export interface RetailBrandsResponse {
  success: boolean;
  brands: any[];
  [key: string]: any;
}

const STORAGE_KEY_RETAIL_HOME = 'jadubazar_cache_retail_home';
const STORAGE_KEY_RETAIL_CATEGORIES = 'jadubazar_cache_retail_categories';
const STORAGE_KEY_RETAIL_BRANDS = 'jadubazar_cache_retail_brands';
const STORAGE_KEY_RETAIL_CATALOG = 'jadubazar_cache_retail_catalog';

const CATEGORY_BN_MAP: Record<string, string> = {
  'mens-fashion': 'পুরুষদের ফ্যাশন',
  'womens-fashion': 'নারীদের ফ্যাশন',
  'shoes-footwear': 'জুতো ও ফুটওয়্যার',
  'watches-bags': 'ঘড়ি ও ব্যাগ',
  'tech-gadgets': 'টেক ও গ্যাজেট',
  'beauty-care': 'বিউটি ও রূপচর্চা',
  'home-decor': 'হোম ও ডেকর',
  'flash-deals': 'ফ্ল্যাশ ডিল',
};

const DEFAULT_RETAIL_BANNER = {
  badge: 'NEW COLLECTION 2026',
  badgeBn: 'নতুন কালেকশন ২০২৬',
  title: 'Elevate Your Everyday Accessories',
  titleBn: 'আপনার প্রতিদিনের অ্যাক্সেসরিজ উন্নত করুন',
  subtitle: 'Explore the most curated collection of modern lifestyle gear, smart electronics, and essentials with fast doorstep delivery.',
  subtitleBn: 'সেরা টেক গ্যাজেট, আধুনিক ফ্যাশন পোশাক এবং প্রিমিয়াম অ্যাক্সেসরিজ উপভোগ করুন দ্রুত হোম ডেলিভারিতে।',
  ctaPrimary: {
    label: 'Shop Now',
    labelBn: 'এখনই কিনুন',
    link: '/products?mode=ecommerce',
  },
  ctaSecondary: {
    label: 'Explore Deals',
    labelBn: 'অফারসমূহ দেখুন',
    link: '/products?mode=ecommerce&promo=flash',
  },
  reviewsScore: 4.9,
  reviewsCount: '12,400+ Verified Buyers',
  reviewsCountBn: '১২,৪০০+ ভেরিফাইড ক্রেতা',
  bgImage: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1200&q=80',
  showPromoBadge: true,
  promoBadgePrefix: 'Up To',
  promoBadgePrefixBn: 'সর্বোচ্চ',
  promoBadgeValue: '50%',
  promoBadgeValueBn: '৫০%',
  promoBadgeSuffix: 'Off',
  promoBadgeSuffixBn: 'ছাড়',
  promoBadgeBg: '#eb9824',
};

const DEFAULT_TOP_BANNER = {
  banner1: {
    badge: 'Limited Time Offer',
    badgeBn: 'সীমিত সময়ের অফার',
    title: 'Up To 70% Off',
    titleBn: '৭০% পর্যন্ত ছাড়',
    subtitle: 'Limited time discount on our signature tech and luxury lifestyle selections.',
    subtitleBn: 'সীমিত সময়ের জন্য বিশেষ ছাড় প্রিমিয়াম গ্যাজেট ও লাইফস্টাইল সামগ্রীতে।',
    ctaText: 'Shop Sale',
    ctaTextBn: 'অফার দেখুন',
    link: '/products?mode=ecommerce&promo=flash',
    hoursLeft: 14,
    minutesLeft: 45,
    secondsLeft: 45,
    gradient: 'from-blue-600 to-indigo-900',
    image: 'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=800&auto=format&fit=crop&q=80',
  },
  banner2: {
    badge: 'New Season Fits',
    badgeBn: 'নতুন সিজন কালেকশন',
    title: 'Trendy Fashion & Apparel',
    titleBn: 'ট্রেন্ডি ফ্যাশন ও পোশাক',
    subtitle: 'Upgrade your wardrobe with latest clothing, shoes, and luxury fits',
    subtitleBn: 'আধুনিক পোশাক, ট্রেন্ডি জুতো ও প্রিমিয়াম ফ্যাশন কালেকশন',
    ctaText: 'Explore Now',
    ctaTextBn: 'কালেকশন দেখুন',
    link: '/products?mode=ecommerce&category=fashion',
    discountBadge: '70% Off',
    discountBadgeBn: '৭০% ছাড়',
    gradient: 'from-orange-500 to-rose-700',
    image: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?w=800&auto=format&fit=crop&q=80',
  },
};

export function mapRetailProduct(raw: any) {
  if (!raw) return raw;
  const id = String(raw.id || raw._id || Math.random().toString(36).substring(7));
  const slug = raw.slug || (typeof raw.id === 'string' ? raw.id : undefined);
  const title = raw.name || raw.title || raw.nameBn || raw.titleBn || 'Product';
  const titleBn = raw.nameBn || raw.titleBn || raw.name || raw.title || '';

  let brand = 'JADUBAZAR';
  if (typeof raw.brand === 'object' && raw.brand !== null) {
    brand = raw.brand.name || raw.brand.title || 'JADUBAZAR';
  } else if (typeof raw.brand === 'string' && raw.brand.trim()) {
    brand = raw.brand;
  } else if (typeof raw.category === 'object' && raw.category?.name) {
    brand = raw.category.name;
  } else if (typeof raw.category === 'string' && raw.category.trim()) {
    brand = raw.category;
  }

  const rawPrice = raw.salesPrice ?? raw.price ?? raw.salePrice ?? raw.discountPrice ?? 0;
  const priceNumber =
    typeof rawPrice === 'number'
      ? rawPrice
      : parseFloat(String(rawPrice).replace(/[^0-9.]/g, '')) || 0;
  const price =
    typeof rawPrice === 'string' && rawPrice.includes('৳')
      ? rawPrice
      : `৳${priceNumber.toLocaleString()}`;

  const rawOldPrice =
    raw.prevPrice ?? raw.oldPrice ?? raw.originalPrice ?? raw.mrp ?? raw.regularPrice;
  let oldPrice = '';
  if (rawOldPrice !== undefined && rawOldPrice !== null) {
    const oldPriceNumber =
      typeof rawOldPrice === 'number'
        ? rawOldPrice
        : parseFloat(String(rawOldPrice).replace(/[^0-9.]/g, '')) || 0;
    oldPrice =
      typeof rawOldPrice === 'string' && rawOldPrice.includes('৳')
        ? rawOldPrice
        : `৳${oldPriceNumber.toLocaleString()}`;
  }

  let discount = raw.discount || raw.discountBadge || '';
  if (!discount && rawOldPrice && rawPrice) {
    const oldNum =
      typeof rawOldPrice === 'number'
        ? rawOldPrice
        : parseFloat(String(rawOldPrice).replace(/[^0-9.]/g, '')) || 0;
    if (oldNum > priceNumber && oldNum > 0) {
      const pct = Math.round(((oldNum - priceNumber) / oldNum) * 100);
      if (pct > 0) discount = `${pct}%`;
    }
  }

  let discountBadge = '';
  if (discount) {
    const discStr = String(discount).trim();
    if (/\d+%\s*off/i.test(discStr)) {
      discountBadge = discStr.toUpperCase();
    } else if (/\d+%/i.test(discStr)) {
      discountBadge = `${discStr} OFF`;
    } else {
      discountBadge = discStr;
    }
  } else if (raw.badge) {
    discountBadge = String(raw.badge);
  }

  const rawImage =
    raw.imageUrl ||
    raw.featuredImage ||
    raw.image ||
    raw.thumbnail ||
    raw.coverImage ||
    (Array.isArray(raw.images) && raw.images[0]) ||
    '';

  const imageUrl = resolveImageUrl(rawImage);

  return {
    id,
    slug,
    brand: String(brand).toUpperCase(),
    title,
    titleBn,
    imageUrl,
    price,
    salesPrice: priceNumber,
    oldPrice: oldPrice || price,
    rating: typeof raw.rating === 'number' ? raw.rating : 5,
    reviewsCount:
      typeof raw.reviewsCount === 'number'
        ? raw.reviewsCount
        : typeof raw.reviews === 'number'
          ? raw.reviews
          : 24,
    discount: String(discount).replace(/\s*off/i, '').trim(),
    discountBadge,
    weight: typeof raw.weight === 'string'
      ? raw.weight
      : typeof raw.unit === 'object' && raw.unit !== null
        ? String(raw.unit.symbol || raw.unit.details || '')
        : typeof raw.unit === 'string'
          ? raw.unit
          : typeof raw.weight === 'number'
            ? `${raw.weight}g`
            : '',
    description: typeof raw.description === 'string' ? raw.description : '',
    colors: Array.isArray(raw.colors) ? raw.colors : [],
    sizes: Array.isArray(raw.sizes) ? raw.sizes : [],
    availableStock: raw.availableStock,
    outOfStock: Boolean(raw.outOfStock),
    isFlashDeal: Boolean(raw.isFlashDeal),
    variants: Array.isArray(raw.variants) ? raw.variants : [],
  };
}

export function mapRetailCategory(raw: any, index: number = 0) {
  if (!raw) return raw;
  const id = String(raw.id || raw._id || index + 1);
  const name = raw.name || raw.title || raw.categoryName || '';
  const slug = raw.slug || (typeof raw.id === 'string' ? raw.id : name);
  const nameBn =
    raw.nameBn ||
    raw.titleBn ||
    CATEGORY_BN_MAP[String(raw.id).toLowerCase()] ||
    CATEGORY_BN_MAP[String(slug).toLowerCase()] ||
    name;

  const rawImage =
    raw.imageUrl ||
    raw.image ||
    raw.thumbnail ||
    raw.icon ||
    (Array.isArray(raw.products) && raw.products[0]?.image) ||
    '';

  const imageUrl = resolveImageUrl(rawImage);

  return {
    id,
    name,
    nameBn,
    titleKey: `cat_${id}`,
    titleEn: name,
    titleBn: nameBn,
    subCategoryName: slug,
    imageUrl,
  };
}

export const retailService = {
  /**
   * Internal helper: Fetches live catalog tree from /api/ecommerce/retail/megamenu
   */
  async getMegaMenu(): Promise<any[]> {
    try {
      const res = await apiRequest<any>(API_ENDPOINTS.CATALOG.RETAIL.MEGAMENU, {
        method: 'GET',
        requiresAuth: false,
      });
      const list = Array.isArray(res?.megaMenu)
        ? res.megaMenu
        : Array.isArray(res?.data?.megaMenu)
          ? res.data.megaMenu
          : [];
      if (list.length > 0) {
        await storage.setItem(STORAGE_KEY_RETAIL_CATALOG, JSON.stringify(list));
      }
      return list;
    } catch (e) {
      console.warn('[RetailService] getMegaMenu failed, reading cache:', e);
      try {
        const cached = await storage.getItem(STORAGE_KEY_RETAIL_CATALOG);
        if (cached) return JSON.parse(cached);
      } catch (err) { }
      return [];
    }
  },

  /**
   * GET /api/ecommerce/retail/home
   * Fetches home storefront feed: hero banners, flash deals, categories, gadgets, fashion, beauty, etc.
   * Hydrates empty arrays from live API catalog so user sees complete, real data.
   */
  async getHome(): Promise<RetailHomeResponse> {
    try {
      const [homeRawRes, megaMenuRawRes] = await Promise.allSettled([
        apiRequest<any>(API_ENDPOINTS.CATALOG.RETAIL.HOME, {
          method: 'GET',
          requiresAuth: false,
        }),
        this.getMegaMenu(),
      ]);

      const homeDataRaw =
        homeRawRes.status === 'fulfilled' ? homeRawRes.value : null;
      let megaMenuList: any[] =
        megaMenuRawRes.status === 'fulfilled' ? megaMenuRawRes.value : [];

      if (!Array.isArray(megaMenuList) || megaMenuList.length === 0) {
        megaMenuList = await this.getMegaMenu();
      }

      let cachedHome: RetailHomeResponse | null = null;
      if (!homeDataRaw || !homeDataRaw.banner) {
        try {
          const cachedStr = await storage.getItem(STORAGE_KEY_RETAIL_HOME);
          if (cachedStr) {
            cachedHome = JSON.parse(cachedStr);
          }
        } catch (e) {}
      }

      const rawPayload =
        homeDataRaw?.data && typeof homeDataRaw.data === 'object' && !Array.isArray(homeDataRaw.data)
          ? { ...homeDataRaw, ...homeDataRaw.data }
          : homeDataRaw || {};

      const normalized: RetailHomeResponse = {
        success: true,
        ...(cachedHome || {}),
        ...rawPayload,
      };

      if (!normalized.banner || !normalized.banner.title) {
        normalized.banner = cachedHome?.banner || DEFAULT_RETAIL_BANNER;
      }
      if (!normalized.topBanner || !normalized.topBanner.banner1) {
        normalized.topBanner = cachedHome?.topBanner || DEFAULT_TOP_BANNER;
      }

      // Category lookups from API catalog
      const techGadgets = megaMenuList.find(
        (c) => c.slug === 'tech-gadgets' || c.id === 'tech-gadgets'
      );
      const mensFashion = megaMenuList.find(
        (c) => c.slug === 'mens-fashion' || c.id === 'mens-fashion'
      );
      const womensFashion = megaMenuList.find(
        (c) => c.slug === 'womens-fashion' || c.id === 'womens-fashion'
      );
      const shoesFootwear = megaMenuList.find(
        (c) => c.slug === 'shoes-footwear' || c.id === 'shoes-footwear'
      );
      const watchesBags = megaMenuList.find(
        (c) => c.slug === 'watches-bags' || c.id === 'watches-bags'
      );
      const beautyCare = megaMenuList.find(
        (c) => c.slug === 'beauty-care' || c.id === 'beauty-care'
      );
      const homeDecor = megaMenuList.find(
        (c) => c.slug === 'home-decor' || c.id === 'home-decor'
      );
      const flashDealsCat = megaMenuList.find(
        (c) => c.slug === 'flash-deals' || c.id === 'flash-deals'
      );

      // 1. Flash Deals Items
      if (!normalized.flashDeals) {
        normalized.flashDeals = { items: [] };
      }
      if (
        !Array.isArray(normalized.flashDeals.items) ||
        normalized.flashDeals.items.length === 0
      ) {
        normalized.flashDeals.items = flashDealsCat?.products || [];
      }

      // 2. Categories
      if (!Array.isArray(normalized.categories) || normalized.categories.length === 0) {
        normalized.categories = megaMenuList.map((cat, idx) => ({
          id: cat.id || `cat_${idx + 1}`,
          name: cat.name || '',
          title: cat.name || '',
          nameBn: CATEGORY_BN_MAP[cat.slug || cat.id] || cat.nameBn,
          slug: cat.slug || cat.id,
          image: cat.image || (Array.isArray(cat.products) && cat.products[0]?.image) || '',
          imageUrl:
            cat.imageUrl ||
            cat.image ||
            (Array.isArray(cat.products) && cat.products[0]?.image) ||
            '',
          products: cat.products || [],
        }));
      }

      // 3. Gadgets
      if (!Array.isArray(normalized.gadgets) || normalized.gadgets.length === 0) {
        normalized.gadgets = techGadgets?.products || [];
      }

      // 4. Fashion
      if (!Array.isArray(normalized.fashion) || normalized.fashion.length === 0) {
        normalized.fashion = [
          ...(mensFashion?.products || []),
          ...(womensFashion?.products || []),
        ];
      }

      // 5. Accessories
      if (!Array.isArray(normalized.accessories) || normalized.accessories.length === 0) {
        normalized.accessories = watchesBags?.products || [];
      }

      // 6. Beauty
      if (!Array.isArray(normalized.beauty) || normalized.beauty.length === 0) {
        normalized.beauty = beautyCare?.products || [];
      }

      // 7. Home Decoration
      if (!Array.isArray(normalized.homeDecoration) || normalized.homeDecoration.length === 0) {
        normalized.homeDecoration = homeDecor?.products || [];
      }

      // 8. New Arrivals
      if (!Array.isArray(normalized.newArrivals) || normalized.newArrivals.length === 0) {
        normalized.newArrivals = [
          ...(shoesFootwear?.products || []),
          ...(womensFashion?.products || []),
        ];
      }

      // 9. Best Sellers
      if (!Array.isArray(normalized.bestSellers) || normalized.bestSellers.length === 0) {
        normalized.bestSellers = [
          ...(flashDealsCat?.products || []).slice(0, 2),
          ...(techGadgets?.products || []).slice(0, 2),
          ...(watchesBags?.products || []).slice(0, 2),
          ...(shoesFootwear?.products || []).slice(0, 2),
        ];
      }

      // 10. Fallback: If still empty (e.g. megaMenu was empty), fetch from live /retail/products
      if (
        (!normalized.flashDeals.items || normalized.flashDeals.items.length === 0) &&
        (!normalized.gadgets || normalized.gadgets.length === 0)
      ) {
        try {
          const prodsRes = await this.getProducts({ limit: 20 });
          if (Array.isArray(prodsRes.products) && prodsRes.products.length > 0) {
            if (!normalized.flashDeals.items?.length) {
              normalized.flashDeals.items = prodsRes.products.slice(0, 8);
            }
            if (!normalized.gadgets?.length) {
              normalized.gadgets = prodsRes.products.slice(0, 8);
            }
            if (!normalized.fashion?.length) {
              normalized.fashion = prodsRes.products.slice(4, 12);
            }
            if (!normalized.newArrivals?.length) {
              normalized.newArrivals = prodsRes.products.slice(0, 10);
            }
            if (!normalized.bestSellers?.length) {
              normalized.bestSellers = prodsRes.products.slice(2, 6);
            }
            if (!normalized.accessories?.length) {
              normalized.accessories = prodsRes.products.slice(6, 12);
            }
            if (!normalized.beauty?.length) {
              normalized.beauty = prodsRes.products.slice(8, 14);
            }
            if (!normalized.homeDecoration?.length) {
              normalized.homeDecoration = prodsRes.products.slice(10, 16);
            }
          }
        } catch (prodErr) {}
      }

      // Resolve Banner Images
      if (normalized?.banner?.bgImage) {
        normalized.banner.bgImage = resolveImageUrl(normalized.banner.bgImage);
      }
      if (normalized?.topBanner?.banner1?.image) {
        normalized.topBanner.banner1.image = resolveImageUrl(normalized.topBanner.banner1.image);
      }
      if (normalized?.topBanner?.banner2?.image) {
        normalized.topBanner.banner2.image = resolveImageUrl(normalized.topBanner.banner2.image);
      }

      if (normalized && typeof normalized === 'object' && (normalized.banner || normalized.topBanner)) {
        await storage.setItem(STORAGE_KEY_RETAIL_HOME, JSON.stringify(normalized));
      }

      return normalized;
    } catch (error) {
      console.warn('[RetailService] getHome failed, checking local cache:', error);
      try {
        const cached = await storage.getItem(STORAGE_KEY_RETAIL_HOME);
        if (cached) {
          return JSON.parse(cached);
        }
      } catch (cacheErr) {}

      return {
        success: true,
        banner: DEFAULT_RETAIL_BANNER,
        topBanner: DEFAULT_TOP_BANNER,
        flashDeals: { items: [] },
        categories: [],
        gadgets: [],
        newArrivals: [],
        fashion: [],
        beauty: [],
        bestSellers: [],
        accessories: [],
        homeDecoration: [],
      };
    }
  },

  /**
   * Helper: Extracts all products across all categories from the live API catalog
   */
  async getAllCatalogProducts(): Promise<any[]> {
    const menu = await this.getMegaMenu();
    const allProds: any[] = [];
    menu.forEach((cat) => {
      if (Array.isArray(cat.products)) {
        cat.products.forEach((p: any) => {
          allProds.push({
            ...p,
            categorySlug: cat.slug,
            categoryName: cat.name,
          });
        });
      }
    });
    return allProds;
  },

  /**
   * GET /api/ecommerce/retail/products
   * Fetches product list with pagination, filtering by category, brand, search keyword, and price.
   * Automatically falls back to live catalog items if product sub-endpoint returns empty.
   */
  async getProducts(filter: RetailProductFilter = {}): Promise<RetailProductsResponse> {
    const params = new URLSearchParams();

    if (filter.page) params.append('page', String(filter.page));
    if (filter.limit) params.append('limit', String(filter.limit));
    if (filter.category) params.append('category', filter.category);
    if (filter.brand) params.append('brand', filter.brand);
    if (filter.search) params.append('search', filter.search);
    if (filter.minPrice !== undefined) params.append('minPrice', String(filter.minPrice));
    if (filter.maxPrice !== undefined) params.append('maxPrice', String(filter.maxPrice));
    if (filter.sortBy) params.append('sortBy', filter.sortBy);
    if (filter.inStock !== undefined) params.append('inStock', String(filter.inStock));

    const queryString = params.toString();
    const endpoint = queryString
      ? `${API_ENDPOINTS.CATALOG.RETAIL.PRODUCTS}?${queryString}`
      : API_ENDPOINTS.CATALOG.RETAIL.PRODUCTS;

    try {
      const data = await apiRequest<RetailProductsResponse>(endpoint, {
        method: 'GET',
        requiresAuth: false,
      });

      const fetchedProducts = Array.isArray(data?.products)
        ? data.products
        : Array.isArray(data?.data)
          ? data.data
          : [];

      if (fetchedProducts.length > 0) {
        return {
          success: true,
          products: fetchedProducts,
          pagination: data?.pagination || {
            page: filter.page || 1,
            limit: filter.limit || 20,
            total: fetchedProducts.length,
            totalPages: 1,
          },
        };
      }
    } catch (error) {
      console.warn('[RetailService] getProducts API fetch failed:', error);
    }

    // Hydrate from live catalog
    const all = await this.getAllCatalogProducts();
    let filtered = [...all];

    if (filter.category) {
      const catLower = filter.category.toLowerCase();
      filtered = filtered.filter(
        (p) =>
          (p.categorySlug && p.categorySlug.toLowerCase().includes(catLower)) ||
          (p.category && String(p.category).toLowerCase().includes(catLower)) ||
          (p.categoryName && p.categoryName.toLowerCase().includes(catLower))
      );
    }

    if (filter.search) {
      const q = filter.search.toLowerCase();
      filtered = filtered.filter(
        (p) =>
          (p.name && p.name.toLowerCase().includes(q)) ||
          (p.nameBn && p.nameBn.includes(q)) ||
          (p.slug && p.slug.toLowerCase().includes(q))
      );
    }

    if (filter.minPrice !== undefined) {
      filtered = filtered.filter((p) => (p.price ?? 0) >= filter.minPrice!);
    }

    if (filter.maxPrice !== undefined) {
      filtered = filtered.filter((p) => (p.price ?? 0) <= filter.maxPrice!);
    }

    if (filter.sortBy === 'price_asc') {
      filtered.sort((a, b) => (a.price ?? 0) - (b.price ?? 0));
    } else if (filter.sortBy === 'price_desc') {
      filtered.sort((a, b) => (b.price ?? 0) - (a.price ?? 0));
    } else if (filter.sortBy === 'rating') {
      filtered.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
    }

    const page = filter.page || 1;
    const limit = filter.limit || 20;
    const start = (page - 1) * limit;
    const paged = filtered.slice(start, start + limit);

    return {
      success: true,
      products: paged,
      pagination: {
        page,
        limit,
        total: filtered.length,
        totalPages: Math.ceil(filtered.length / limit) || 1,
      },
    };
  },

  /**
   * GET /api/ecommerce/retail/products/[slug]
   * Fetches complete single product detail by slug or ID.
   * Falls back to live catalog lookup.
   */
  async getProductDetail(slug: string): Promise<RetailProductDetailResponse> {
    const cleanSlug = encodeURIComponent(slug.trim());
    try {
      const data = await apiRequest<RetailProductDetailResponse>(
        API_ENDPOINTS.CATALOG.RETAIL.PRODUCT_DETAIL(cleanSlug),
        {
          method: 'GET',
          requiresAuth: false,
        }
      );

      if (data?.product || data?.data) {
        return {
          success: true,
          product: data.product || data.data,
          relatedProducts: data.relatedProducts || [],
        };
      }
    } catch (error) {
      // Endpoint may return 404 if not seeded individually
    }

    // Lookup in live catalog
    const all = await this.getAllCatalogProducts();
    const found = all.find(
      (p) =>
        p.slug === slug ||
        p.id === slug ||
        String(p.id) === String(slug) ||
        p.slug === decodeURIComponent(slug)
    );

    if (found) {
      const related = all
        .filter((p) => p.categorySlug === found.categorySlug && p.id !== found.id)
        .slice(0, 4);
      return {
        success: true,
        product: found,
        relatedProducts: related,
      };
    }

    return {
      success: false,
      product: null,
      relatedProducts: [],
    };
  },

  /**
   * GET /api/ecommerce/retail/categories
   * Fetches list of categories under the retail vertical.
   */
  async getCategories(): Promise<RetailCategoriesResponse> {
    try {
      const data = await apiRequest<RetailCategoriesResponse>(
        API_ENDPOINTS.CATALOG.RETAIL.CATEGORIES,
        {
          method: 'GET',
          requiresAuth: false,
        }
      );

      const cats = Array.isArray(data?.categories)
        ? data.categories
        : Array.isArray(data?.data)
          ? data.data
          : [];

      if (cats.length > 0) {
        await storage.setItem(STORAGE_KEY_RETAIL_CATEGORIES, JSON.stringify(cats));
        return { success: true, categories: cats };
      }
    } catch (error) {
      console.warn('[RetailService] getCategories endpoint failed:', error);
    }

    // Fall back to live catalog categories
    const menu = await this.getMegaMenu();
    if (menu.length > 0) {
      const mappedCats = menu.map((cat, idx) => ({
        id: cat.id || `cat_${idx + 1}`,
        name: cat.name || '',
        nameBn: CATEGORY_BN_MAP[cat.slug || cat.id] || cat.nameBn,
        slug: cat.slug || cat.id,
        imageUrl:
          cat.imageUrl ||
          cat.image ||
          (Array.isArray(cat.products) && cat.products[0]?.image) ||
          '',
        productCount: Array.isArray(cat.products) ? cat.products.length : 0,
      }));
      await storage.setItem(STORAGE_KEY_RETAIL_CATEGORIES, JSON.stringify(mappedCats));
      return { success: true, categories: mappedCats };
    }

    try {
      const cached = await storage.getItem(STORAGE_KEY_RETAIL_CATEGORIES);
      if (cached) return { success: true, categories: JSON.parse(cached) };
    } catch (e) { }

    return { success: false, categories: [] };
  },

  /**
   * GET /api/ecommerce/retail/brands
   * Fetches list of brands under the retail vertical.
   */
  async getBrands(): Promise<RetailBrandsResponse> {
    try {
      const data = await apiRequest<RetailBrandsResponse>(
        API_ENDPOINTS.CATALOG.RETAIL.BRANDS,
        {
          method: 'GET',
          requiresAuth: false,
        }
      );

      const b = Array.isArray(data?.brands)
        ? data.brands
        : Array.isArray(data?.data)
          ? data.data
          : [];

      if (b.length > 0) {
        await storage.setItem(STORAGE_KEY_RETAIL_BRANDS, JSON.stringify(b));
        return { success: true, brands: b };
      }
    } catch (error) {
      console.warn('[RetailService] getBrands failed:', error);
    }

    // Extract brands from catalog
    const all = await this.getAllCatalogProducts();
    const brandSet = new Set<string>();
    all.forEach((p) => {
      if (p.brand && typeof p.brand === 'string') brandSet.add(p.brand);
      if (p.category && typeof p.category === 'string') brandSet.add(p.category);
    });

    const generatedBrands = Array.from(brandSet).map((name, i) => ({
      id: `brand_${i + 1}`,
      name,
      slug: name.toLowerCase().replace(/\s+/g, '-'),
    }));

    return {
      success: true,
      brands: generatedBrands,
    };
  },

  /**
   * GET /api/ecommerce/retail/products/flash-deals
   * Fetches time-limited flash promotions with pagination.
   */
  async getFlashDeals(page: number = 1, limit: number = 20): Promise<any[]> {
    try {
      const data = await apiRequest<any>(
        `${API_ENDPOINTS.CATALOG.RETAIL.FLASH_DEALS}?page=${page}&limit=${limit}`,
        { method: 'GET', requiresAuth: false }
      );
      const items = Array.isArray(data?.flashDeals)
        ? data.flashDeals
        : Array.isArray(data?.products)
          ? data.products
          : Array.isArray(data?.data)
            ? data.data
            : [];
      if (items.length > 0) return items;
    } catch (e) { }

    const menu = await this.getMegaMenu();
    const fdCat = menu.find((c) => c.slug === 'flash-deals' || c.id === 'flash-deals');
    return fdCat?.products || [];
  },

  /**
   * GET /api/ecommerce/retail/products/best-sellers
   * Fetches top-selling items with pagination.
   */
  async getBestSellers(page: number = 1, limit: number = 20): Promise<any[]> {
    try {
      const data = await apiRequest<any>(
        `${API_ENDPOINTS.CATALOG.RETAIL.BEST_SELLERS}?page=${page}&limit=${limit}`,
        { method: 'GET', requiresAuth: false }
      );
      const items = Array.isArray(data?.bestSellers)
        ? data.bestSellers
        : Array.isArray(data?.products)
          ? data.products
          : Array.isArray(data?.data)
            ? data.data
            : [];
      if (items.length > 0) return items;
    } catch (e) { }

    const all = await this.getAllCatalogProducts();
    return all.filter((p) => (p.rating ?? 0) >= 4.8 || p.badge).slice(0, limit);
  },

  /**
   * GET /api/ecommerce/retail/products/new-arrivals
   * Fetches latest items added with pagination.
   */
  async getNewArrivals(page: number = 1, limit: number = 20): Promise<any[]> {
    try {
      const data = await apiRequest<any>(
        `${API_ENDPOINTS.CATALOG.RETAIL.NEW_ARRIVALS}?page=${page}&limit=${limit}`,
        { method: 'GET', requiresAuth: false }
      );
      const items = Array.isArray(data?.newArrivals)
        ? data.newArrivals
        : Array.isArray(data?.products)
          ? data.products
          : Array.isArray(data?.data)
            ? data.data
            : [];
      if (items.length > 0) return items;
    } catch (e) { }

    const menu = await this.getMegaMenu();
    const shoes = menu.find((c) => c.slug === 'shoes-footwear');
    const women = menu.find((c) => c.slug === 'womens-fashion');
    return [...(shoes?.products || []), ...(women?.products || [])].slice(0, limit);
  },
};
