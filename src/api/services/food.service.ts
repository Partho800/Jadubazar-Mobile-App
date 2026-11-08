/**
 * Food Delivery Storefront Service
 * Connects to live ERP Food endpoints:
 * - GET /api/ecommerce/food/restaurants (List of restaurants)
 * - GET /api/ecommerce/food/restaurants/[slug] (Restaurant menu details)
 * - GET /api/ecommerce/food/dishes (List of dishes / search)
 * - GET /api/ecommerce/food/categories (Food categories)
 *
 * Built with native zero-dependency HTTP client via apiRequest.
 */

import { apiRequest } from '../client';
import { API_ENDPOINTS } from '../endpoints';
import { resolveImageUrl } from '../config';

export { resolveImageUrl };

export interface FoodRestaurant {
  id: string;
  name: string;
  nameBn?: string;
  slug: string;
  categories: string;
  rating: number;
  reviewsCount?: number;
  deliveryTime: string;
  minOrder?: number;
  logoUrl: string;
  coverUrl?: string;
  isActive?: boolean;
  address?: string;
  phone?: string;
  [key: string]: any;
}

export interface FoodDish {
  id: string;
  name: string;
  nameBn?: string;
  title?: string;
  description?: string;
  descriptionBn?: string;
  price: number;
  originalPrice?: number;
  rating: number;
  reviewsCount: number;
  imageUrl: string;
  category: string;
  categorySlug?: string;
  restaurant?: string;
  restaurantSlug?: string;
  discountBadge?: string;
  isHot?: boolean;
  isPreOrder?: boolean;
  isOutOfStock?: boolean;
  timeTag?: string;
  prepTime?: string;
  filterCategory?: 'platters' | 'breakfast' | 'evening';
  [key: string]: any;
}

export interface FoodCategory {
  id: string;
  title: string;
  titleBn?: string;
  name?: string;
  nameBn?: string;
  imageUrl: string;
  icon?: string;
  itemsCount?: number;
  [key: string]: any;
}

export interface FoodHeroData {
  badge?: string;
  badgeBn?: string;
  title?: string;
  titleBn?: string;
  subtitle?: string;
  subtitleBn?: string;
  bgImage?: string;
  ctaPrimaryLabel?: string;
  ctaPrimaryLabelBn?: string;
  ctaPrimaryLink?: string;
  ctaSecondaryLabel?: string;
  ctaSecondaryLabelBn?: string;
  ctaSecondaryLink?: string;
  deliveryTimeEstimate?: string;
  deliveryTimeEstimateBn?: string;
  happyCustomers?: string;
  happyCustomersBn?: string;
  reviewsScore?: number;
  promoBadgePrefix?: string;
  promoBadgePrefixBn?: string;
  promoBadgeValue?: string;
  promoBadgeValueBn?: string;
  promoBadgeSuffix?: string;
  promoBadgeSuffixBn?: string;
  showPromoBadge?: boolean;
  promoBadgeBg?: string;
  trustSignals?: Array<{
    id: string;
    icon?: string;
    title: string;
    titleBn?: string;
    description?: string;
    descriptionBn?: string;
  }>;
}

export interface FoodPageFeed {
  hero?: FoodHeroData;
  dailyDeals?: any;
  dealsBanner?: any;
  banners?: any[];
  restaurants: FoodRestaurant[];
  categories: FoodCategory[];
  allDishes: FoodDish[];
  specialDishes: FoodDish[];
  preorderDishes: FoodDish[];
  kacchiDishes: FoodDish[];
  burgerDishes: FoodDish[];
  dessertDishes: FoodDish[];
  trustSignals?: any[];
}

function normalizePrice(val: any): number {
  if (typeof val === 'number') return val;
  if (!val) return 0;
  const cleaned = String(val).replace(/[^0-9.]/g, '');
  return parseFloat(cleaned) || 0;
}

function mapDish(item: any, idx: number): FoodDish {
  const price = normalizePrice(item.price || item.salesPrice);
  const originalPrice = normalizePrice(item.prevPrice || item.oldPrice);
  let discountBadge = item.discountBadge || item.badge;
  if (!discountBadge && originalPrice > price && originalPrice > 0) {
    const pct = Math.round(((originalPrice - price) / originalPrice) * 100);
    if (pct > 0) discountBadge = `${pct}% OFF`;
  }

  const rawImg =
    item.image ||
    item.imageUrl ||
    item.thumbnail ||
    (Array.isArray(item.images) && item.images.length > 0 ? item.images[0] : '');

  return {
    id: String(item.id || item._id || item.slug || `dish-${idx}`),
    name: item.name || item.title || 'Food Dish',
    nameBn: item.nameBn || item.titleBn || item.name_bn,
    title: item.title || item.name || 'Food Dish',
    titleBn: item.titleBn || item.nameBn,
    description: item.description,
    descriptionBn: item.descriptionBn,
    price,
    originalPrice: originalPrice > price ? originalPrice : undefined,
    rating: typeof item.rating === 'number' ? item.rating : 4.8,
    reviewsCount: item.reviewsCount || item.reviews || 0,
    imageUrl: resolveImageUrl(rawImg),
    category: typeof item.category === 'object' && item.category
      ? String(item.category.name || item.category.title || 'Food delivery')
      : String(item.category || item.categoryName || 'Food delivery'),
    categorySlug: typeof item.category === 'object' && item.category
      ? String(item.category.slug || item.categorySlug || '')
      : String(item.categorySlug || item.category || ''),
    restaurant: typeof item.restaurant === 'object' && item.restaurant
      ? String(item.restaurant.name || item.restaurant.title || '')
      : String(item.restaurant || item.restaurantName || ''),
    restaurantSlug: typeof item.restaurant === 'object' && item.restaurant
      ? String(item.restaurant.slug || item.restaurantSlug || '')
      : item.restaurantSlug,
    discountBadge,
    isHot: Boolean(item.isHot || item.hot),
    isPreOrder: Boolean(item.isPreOrder || item.preOrder || item.isPreOrderOnly),
    timeTag: item.preparationTime || item.timeTag || item.deliveryTime || '20-30 min',
    prepTime: item.preparationTime || item.prepTime || '15-20 min',
    filterCategory: item.filterCategory || (item.isPreOrder || item.isPreOrderOnly ? 'platters' : 'evening'),
  };
}

export const foodService = {
  /**
   * Fetch all restaurants from GET /api/ecommerce/food/restaurants
   */
  async getRestaurants(filter?: { page?: number; limit?: number; search?: string }): Promise<FoodRestaurant[]> {
    try {
      const queryParts: string[] = [];
      if (filter?.page) queryParts.push(`page=${filter.page}`);
      if (filter?.limit) queryParts.push(`limit=${filter.limit}`);
      if (filter?.search) queryParts.push(`search=${encodeURIComponent(filter.search)}`);
      const query = queryParts.length > 0 ? `?${queryParts.join('&')}` : '';

      const res = await apiRequest<{ success?: boolean; restaurants?: any[] }>(
        `${API_ENDPOINTS.CATALOG.FOOD.RESTAURANTS}${query}`,
        { method: 'GET', requiresAuth: false }
      );

      const list = res?.restaurants || (Array.isArray(res) ? res : []);
      if (!Array.isArray(list) || list.length === 0) {
        return [];
      }

      return list.map((item: any, idx: number) => ({
        id: String(item.id || item._id || item.slug || `rest-${idx}`),
        name: item.name || item.title || 'Restaurant',
        nameBn: item.nameBn || item.name_bn,
        slug: item.slug || String(item.id || `rest-${idx}`),
        categories: Array.isArray(item.categories)
          ? item.categories.join(' • ')
          : String(item.cuisine || item.categories || '').toUpperCase(),
        rating: typeof item.rating === 'number' ? item.rating : 4.8,
        reviewsCount: item.reviewsCount || item.reviews || 0,
        deliveryTime: item.deliveryTime || '25-35 min',
        minOrder: normalizePrice(item.minOrder || 0),
        logoUrl: resolveImageUrl(item.logo || item.logoUrl || item.image || item.cover || ''),
        coverUrl: resolveImageUrl(item.cover || item.coverUrl || item.banner || ''),
        isActive: item.isActive !== false && item.isOpen !== false,
        address: item.address || item.location,
        phone: item.phone,
      }));
    } catch (err) {
      console.warn('[foodService.getRestaurants] Failed to fetch restaurants:', err);
      return [];
    }
  },

  /**
   * Fetch restaurant details & menu from GET /api/ecommerce/food/restaurants/[slug]
   */
  async getRestaurantDetail(slug: string): Promise<any> {
    try {
      return await apiRequest(API_ENDPOINTS.CATALOG.FOOD.RESTAURANT_DETAIL(slug), {
        method: 'GET',
        requiresAuth: false,
      });
    } catch (err) {
      console.warn(`[foodService.getRestaurantDetail] Failed for ${slug}:`, err);
      return null;
    }
  },

  /**
   * Fetch all dishes from GET /api/ecommerce/food/dishes
   */
  async getDishes(filter?: {
    page?: number;
    limit?: number;
    category?: string;
    search?: string;
    restaurantSlug?: string;
  }): Promise<FoodDish[]> {
    try {
      const queryParts: string[] = [];
      if (filter?.page) queryParts.push(`page=${filter.page}`);
      if (filter?.limit) queryParts.push(`limit=${filter.limit || 50}`);
      if (filter?.category) queryParts.push(`category=${encodeURIComponent(filter.category)}`);
      if (filter?.search) queryParts.push(`search=${encodeURIComponent(filter.search)}`);
      if (filter?.restaurantSlug) queryParts.push(`restaurant=${encodeURIComponent(filter.restaurantSlug)}`);
      const query = queryParts.length > 0 ? `?${queryParts.join('&')}` : '';

      const res = await apiRequest<{ success?: boolean; dishes?: any[] }>(
        `${API_ENDPOINTS.CATALOG.FOOD.DISHES}${query}`,
        { method: 'GET', requiresAuth: false }
      );

      const list = res?.dishes || (Array.isArray(res) ? res : []);
      if (!Array.isArray(list) || list.length === 0) {
        return [];
      }

      return list.map(mapDish);
    } catch (err) {
      console.warn('[foodService.getDishes] Failed to fetch dishes:', err);
      return [];
    }
  },

  /**
   * Fetch all food categories from GET /api/ecommerce/food/categories
   */
  async getCategories(): Promise<FoodCategory[]> {
    try {
      const res = await apiRequest<{ success?: boolean; categories?: any[] }>(
        API_ENDPOINTS.CATALOG.FOOD.CATEGORIES,
        { method: 'GET', requiresAuth: false }
      );

      const list = res?.categories || (Array.isArray(res) ? res : []);
      if (!Array.isArray(list) || list.length === 0) {
        return [];
      }

      return list.map((cat: any, idx: number) => ({
        id: String(cat.slug || cat.id || `fc-${idx}`),
        title: cat.name || cat.title || 'Category',
        titleBn: cat.nameBn || cat.name_bn,
        name: cat.name || cat.title || 'Category',
        nameBn: cat.nameBn || cat.name_bn,
        imageUrl: resolveImageUrl(cat.image || cat.imageUrl || cat.icon || ''),
        icon: cat.icon,
        itemsCount: cat.itemsCount || cat.count || 0,
      }));
    } catch (err) {
      console.warn('[foodService.getCategories] Failed to fetch categories:', err);
      return [];
    }
  },

  /**
   * Fetch Food Home feed from GET /api/ecommerce/food/home
   * Returns dynamic hero banner texts, image, badges and food verticals
   */
  async getFoodHome(): Promise<{
    hero?: FoodHeroData;
    dailyDeals?: any;
    dealsBanner?: any;
    banners?: any[];
    trustSignals?: any[];
    categories?: FoodCategory[];
    popularDishes?: FoodDish[];
    platters?: FoodDish[];
    biryani?: FoodDish[];
    fastFood?: FoodDish[];
    desserts?: FoodDish[];
  } | null> {
    try {
      const res = await apiRequest<{ success?: boolean; data?: any }>(
        API_ENDPOINTS.CATALOG.FOOD.HOME,
        { method: 'GET', requiresAuth: false }
      );
      if (!res || !res.data) return null;
      const data = res.data;
      const banner = data.banner || data.settings?.heroBanner || {};
      const trustSignals = Array.isArray(data.trustSignals) ? data.trustSignals : [];

      const hero: FoodHeroData = {
        badge: banner.badge,
        badgeBn: banner.badgeBn,
        title: banner.title,
        titleBn: banner.titleBn,
        subtitle: banner.subtitle,
        subtitleBn: banner.subtitleBn,
        bgImage: resolveImageUrl(banner.bgImage),
        ctaPrimaryLabel: banner.ctaPrimary?.label || banner.ctaPrimaryLabel,
        ctaPrimaryLabelBn: banner.ctaPrimary?.labelBn || banner.ctaPrimaryLabelBn,
        ctaPrimaryLink: banner.ctaPrimary?.link || banner.ctaPrimaryLink,
        ctaSecondaryLabel: banner.ctaSecondary?.label || banner.ctaSecondaryLabel,
        ctaSecondaryLabelBn: banner.ctaSecondary?.labelBn || banner.ctaSecondaryLabelBn,
        ctaSecondaryLink: banner.ctaSecondary?.link || banner.ctaSecondaryLink,
        deliveryTimeEstimate: banner.deliveryTimeEstimate,
        deliveryTimeEstimateBn: banner.deliveryTimeEstimateBn,
        happyCustomers: banner.happyCustomers,
        happyCustomersBn: banner.happyCustomersBn,
        reviewsScore: banner.reviewsScore || 4.9,
        promoBadgePrefix: banner.promoBadgePrefix,
        promoBadgePrefixBn: banner.promoBadgePrefixBn,
        promoBadgeValue: banner.promoBadgeValue,
        promoBadgeValueBn: banner.promoBadgeValueBn,
        promoBadgeSuffix: banner.promoBadgeSuffix,
        promoBadgeSuffixBn: banner.promoBadgeSuffixBn,
        showPromoBadge: banner.showPromoBadge,
        promoBadgeBg: banner.promoBadgeBg,
        trustSignals,
      };

      const rawBanners =
        data.banners ||
        data.carousel ||
        data.slider ||
        data.settings?.banners ||
        data.settings?.carouselBanners ||
        null;

      const homeCategories: FoodCategory[] = Array.isArray(data.categories)
        ? data.categories.map((cat: any, idx: number) => ({
            id: String(cat.slug || cat.id || `fc-${idx}`),
            title: cat.name || cat.title || 'Category',
            titleBn: cat.nameBn || cat.name_bn,
            name: cat.name || cat.title || 'Category',
            nameBn: cat.nameBn || cat.name_bn,
            imageUrl: resolveImageUrl(cat.image || cat.imageUrl || cat.icon || ''),
            icon: cat.icon,
            itemsCount: cat.itemsCount || cat.itemCount || cat.count || 0,
          }))
        : [];

      return {
        hero,
        dailyDeals: data.dailyDeals || data.settings?.dailyDeals || null,
        dealsBanner: data.dealsBanner || null,
        banners: Array.isArray(rawBanners) ? rawBanners : undefined,
        trustSignals,
        categories: homeCategories,
        popularDishes: Array.isArray(data.popularDishes) ? data.popularDishes.map(mapDish) : [],
        platters: Array.isArray(data.platters) ? data.platters.map(mapDish) : [],
        biryani: Array.isArray(data.biryani) ? data.biryani.map(mapDish) : [],
        fastFood: Array.isArray(data.fastFood) ? data.fastFood.map(mapDish) : [],
        desserts: Array.isArray(data.desserts) ? data.desserts.map(mapDish) : [],
      };
    } catch (err) {
      console.warn('[foodService.getFoodHome] Failed:', err);
      return null;
    }
  },

  /**
   * Comprehensive Food Delivery Page Feed
   * Fetches home settings (hero, trust signals), restaurants, dishes, and categories
   */
  async getFoodPageFeed(): Promise<FoodPageFeed> {
    const [homeResult, restsResult, dishesResult, catsResult] = await Promise.allSettled([
      this.getFoodHome(),
      this.getRestaurants({ limit: 20 }),
      this.getDishes({ limit: 100 }),
      this.getCategories(),
    ]);

    const homeData = homeResult.status === 'fulfilled' ? homeResult.value : null;

    const restaurants: FoodRestaurant[] =
      restsResult.status === 'fulfilled' ? restsResult.value : [];

    const fetchedDishes: FoodDish[] =
      dishesResult.status === 'fulfilled' ? dishesResult.value : [];

    const homeDishes: FoodDish[] = homeData
      ? [
          ...(homeData.popularDishes || []),
          ...(homeData.platters || []),
          ...(homeData.biryani || []),
          ...(homeData.fastFood || []),
          ...(homeData.desserts || []),
        ]
      : [];

    const allDishes: FoodDish[] = fetchedDishes.length > 0 ? fetchedDishes : homeDishes;

    const endpointCats = catsResult.status === 'fulfilled' ? catsResult.value : [];
    const homeCats = homeData?.categories || [];
    const validHomeCats = homeCats.filter((c: any) => c.imageUrl);
    const categories: FoodCategory[] =
      validHomeCats.length > 0
        ? homeCats
        : endpointCats.length > 0
        ? endpointCats
        : homeCats;

    // Filter or pick dishes dynamically for vertical carousels
    const kacchiDishes = (homeData?.biryani && homeData.biryani.length > 0)
      ? homeData.biryani
      : allDishes.filter((d) => {
          const text = `${d.name} ${d.category} ${d.categorySlug || ''}`.toLowerCase();
          return (
            text.includes('biryani') ||
            text.includes('kacchi') ||
            text.includes('tehari') ||
            text.includes('polao') ||
            text.includes('rice')
          );
        });

    const burgerDishes = (homeData?.fastFood && homeData.fastFood.length > 0)
      ? homeData.fastFood
      : allDishes.filter((d) => {
          const text = `${d.name} ${d.category} ${d.categorySlug || ''}`.toLowerCase();
          return (
            text.includes('burger') ||
            text.includes('pizza') ||
            text.includes('fast') ||
            text.includes('fry') ||
            text.includes('wings')
          );
        });

    const dessertDishes = (homeData?.desserts && homeData.desserts.length > 0)
      ? homeData.desserts
      : allDishes.filter((d) => {
          const text = `${d.name} ${d.category} ${d.categorySlug || ''}`.toLowerCase();
          return (
            text.includes('dessert') ||
            text.includes('shake') ||
            text.includes('sweet') ||
            text.includes('doi') ||
            text.includes('falooda') ||
            text.includes('cake') ||
            text.includes('ice cream')
          );
        });

    const preorderDishes = (homeData?.platters && homeData.platters.length > 0)
      ? homeData.platters
      : allDishes.filter((d) => {
          const text = `${d.name} ${d.category} ${d.categorySlug || ''}`.toLowerCase();
          return (
            d.isPreOrder ||
            text.includes('platter') ||
            text.includes('pre-order') ||
            text.includes('feast') ||
            text.includes('box')
          );
        });

    return {
      hero: homeData?.hero,
      dailyDeals: homeData?.dailyDeals,
      dealsBanner: homeData?.dealsBanner,
      banners: homeData?.banners,
      trustSignals: homeData?.trustSignals,
      restaurants,
      categories,
      allDishes,
      specialDishes: allDishes,
      kacchiDishes,
      burgerDishes,
      dessertDishes,
      preorderDishes,
    };
  },
};

