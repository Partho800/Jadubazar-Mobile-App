/**
 * Pharmacy Storefront Service
 * Connects to live ERP Pharmacy endpoints:
 * - GET /api/ecommerce/pharmacy/home (Storefront hero, banner, services, trust indicators)
 * - GET /api/ecommerce/pharmacy/products (Medicines & healthcare products list / search)
 * - GET /api/ecommerce/pharmacy/generics (Medicine generics list)
 * - GET /api/ecommerce/pharmacy/groups (Therapeutic groups list)
 * - POST /api/ecommerce/pharmacy/prescriptions (Submit doctor prescription for pharmacist review)
 *
 * Built with native zero-dependency HTTP client via apiRequest.
 */

import { apiRequest } from '../client';
import { API_ENDPOINTS } from '../endpoints';
import { resolveImageUrl } from '../config';

export { resolveImageUrl };

export interface PharmacyProduct {
  id: string;
  name: string;
  nameBn?: string;
  defaultTitle: string;
  titleKey?: string;
  brand: string;
  genericName?: string;
  genericNameBn?: string;
  therapeuticGroup?: string;
  dosageForm?: string;
  strength?: string;
  price: number;
  oldPrice?: number;
  rating: number;
  reviewsCount: number;
  imageUrl: string;
  specBadge: string;
  discountBadge?: string;
  categoryName: string;
  categorySlug?: string;
  inStock?: boolean;
  prescriptionRequired?: boolean;
  description?: string;
  descriptionBn?: string;
  [key: string]: any;
}

export interface PharmacyGeneric {
  id: string;
  name: string;
  nameBn?: string;
  slug?: string;
  productsCount?: number;
  description?: string;
  [key: string]: any;
}

export interface PharmacyGroup {
  id: string;
  name: string;
  nameBn?: string;
  slug?: string;
  productsCount?: number;
  description?: string;
  [key: string]: any;
}

export interface PharmacyCategory {
  id: string;
  title: string;
  titleBn?: string;
  titleKey?: string;
  name?: string;
  nameBn?: string;
  slug?: string;
  imageUrl?: string;
  iconName?: string;
  icon?: string;
  itemsCount?: number;
  isDashedRing?: boolean;
  [key: string]: any;
}

export interface PharmacyHeroData {
  badge?: string;
  badgeBn?: string;
  title?: string;
  titleBn?: string;
  subtitle?: string;
  subtitleBn?: string;
  pharmacistBadge?: string;
  pharmacistBadgeBn?: string;
  bgImage?: string;
  image?: string;
  heroImage?: string;
  illustration?: string;
  showPromoBadge?: boolean;
  promoBadgePrefix?: string;
  promoBadgePrefixBn?: string;
  promoBadgeValue?: string;
  promoBadgeValueBn?: string;
  promoBadgeSuffix?: string;
  promoBadgeSuffixBn?: string;
  promoBadgeBg?: string;
  ctaPrimaryLabel?: string;
  ctaPrimaryLabelBn?: string;
  ctaPrimaryLink?: string;
  ctaSecondaryLabel?: string;
  ctaSecondaryLabelBn?: string;
  ctaSecondaryLink?: string;
  trustFeatures?: Array<{
    id?: string;
    title: string;
    titleBn?: string;
    subtitle?: string;
    subtitleBn?: string;
    icon?: string;
    color?: string;
  }>;
  bulletFeatures?: Array<{
    id?: string;
    title: string;
    titleBn?: string;
    icon?: string;
    color?: string;
  }>;
  avatarImages?: string[];
  avatars?: string[];
  customerAvatars?: string[];
  trustedText?: string;
  trustedTextBn?: string;
  rating?: number | string;
  ratingScore?: number | string;
  reviewsText?: string;
  reviewsTextBn?: string;
  reviewsCount?: number | string;
  [key: string]: any;
}

export interface PrescriptionBannerData {
  enabled?: boolean;
  title?: string;
  titleBn?: string;
  subtitle?: string;
  subtitleBn?: string;
  buttonLabel?: string;
  buttonLabelBn?: string;
  buttonLink?: string;
  image?: string;
}

export interface PharmacyServiceItem {
  id: string;
  title: string;
  titleBn?: string;
  subtitle: string;
  subtitleBn?: string;
  actionText: string;
  actionTextBn?: string;
  actionLink?: string;
  icon?: string;
}

export interface PrescriptionQuotedItem {
  name: string;
  qty: number;
  price: number;
}

export interface PrescriptionRecord {
  id: string;
  clientId?: string;
  customerName?: string;
  phone?: string;
  imageUrl?: string;
  fileUrl?: string;
  notes?: string;
  deliveryAddress?: string;
  status: string;
  statusBn?: string;
  estimatedReviewMinutes?: number;
  createdAt?: string;
  items?: PrescriptionQuotedItem[];
  totalQuoted?: number;
}

export interface PrescriptionSubmitPayload {
  imageUrl?: string;
  fileUrl?: string;
  image?: string;
  notes?: string;
  deliveryAddress?: string;
  phone?: string;
  contactNumber?: string;
  patientName?: string;
  patientAge?: string | number;
}

export interface PrescriptionSubmitResponse {
  success: boolean;
  message: string;
  data?: PrescriptionRecord;
  prescription?: PrescriptionRecord;
  error?: string;
}

export interface PharmacyPageFeed {
  hero?: PharmacyHeroData;
  prescriptionBanner?: PrescriptionBannerData;
  categories: PharmacyCategory[];
  generics: PharmacyGeneric[];
  groups: PharmacyGroup[];
  products: PharmacyProduct[];
  everydayMedicines: PharmacyProduct[];
  motherBaby: PharmacyProduct[];
  medicalDevices: PharmacyProduct[];
  healthNutrition: PharmacyProduct[];
  services: PharmacyServiceItem[];
  trustIndicators: any[];
  promoWidgets?: any;
}

function normalizePrice(val: any): number {
  if (typeof val === 'number') return val;
  if (!val) return 0;
  const cleaned = String(val).replace(/[^0-9.]/g, '');
  return parseFloat(cleaned) || 0;
}

function mapProduct(item: any, idx: number): PharmacyProduct {
  const price = normalizePrice(item.price || item.salesPrice || item.mrp);
  const oldPrice = normalizePrice(item.prevPrice || item.oldPrice || item.regularPrice);
  let discountBadge = item.discountBadge || item.badge;
  if (!discountBadge && oldPrice > price && oldPrice > 0) {
    const pct = Math.round(((oldPrice - price) / oldPrice) * 100);
    if (pct > 0) discountBadge = `${pct}% OFF`;
  }

  const rawImg =
    item.image ||
    item.imageUrl ||
    item.thumbnail ||
    (Array.isArray(item.images) && item.images.length > 0 ? item.images[0] : '');

  const strength = item.strength || item.dosage || '';
  const form = item.dosageForm || item.form || item.unit || 'PACK';
  const specBadge = strength ? `${strength} ${form}`.trim().toUpperCase() : form.toUpperCase();

  const title = item.name || item.title || item.defaultTitle || 'Medicine';

  return {
    id: String(item.id || item._id || item.slug || `ph-prod-${idx}`),
    name: title,
    nameBn: item.nameBn || item.titleBn,
    defaultTitle: title,
    titleKey: item.titleKey,
    brand: typeof item.brand === 'object' && item.brand
      ? String(item.brand.name || item.brand.title || item.brand.slug || 'SQUARE PHARMA')
      : String(item.brand || item.manufacturer || item.company || 'SQUARE PHARMA'),
    genericName: item.genericName || item.generic,
    genericNameBn: item.genericNameBn,
    therapeuticGroup: item.therapeuticGroup || item.group,
    dosageForm: item.dosageForm || item.form,
    strength: item.strength,
    price,
    oldPrice: oldPrice > price ? oldPrice : undefined,
    rating: typeof item.rating === 'number' ? item.rating : 4.8,
    reviewsCount: item.reviewsCount || item.reviews || 120,
    imageUrl: resolveImageUrl(rawImg),
    specBadge: item.specBadge || specBadge,
    discountBadge,
    categoryName: typeof item.category === 'object' && item.category
      ? String(item.category.name || item.category.title || 'Medicine')
      : String(item.categoryName || item.category || 'Medicine'),
    categorySlug: typeof item.category === 'object' && item.category
      ? String(item.category.slug || item.categorySlug || '')
      : (item.categorySlug || (typeof item.category === 'string' ? item.category : '')),
    inStock: item.inStock !== false,
    prescriptionRequired: Boolean(
      item.prescriptionRequired ||
      item.requiresPrescription ||
      item.isRx ||
      item.specifications?.RequiresPrescription === 'Yes' ||
      item.specifications?.requiresPrescription === true
    ),
    requiresPrescription: Boolean(
      item.prescriptionRequired ||
      item.requiresPrescription ||
      item.isRx ||
      item.specifications?.RequiresPrescription === 'Yes' ||
      item.specifications?.requiresPrescription === true
    ),
    specifications: item.specifications,
    description: item.description,
    descriptionBn: item.descriptionBn,
  };
}

export const pharmacyService = {
  /**
   * Fetch Pharmacy Home storefront config from GET /api/ecommerce/pharmacy/home
   */
  async getPharmacyHome(): Promise<{
    banner?: PharmacyHeroData;
    hero?: PharmacyHeroData;
    prescriptionBanner?: PrescriptionBannerData;
    categories?: PharmacyCategory[];
    everydayMedicines?: PharmacyProduct[];
    motherBaby?: PharmacyProduct[];
    medicalDevices?: PharmacyProduct[];
    healthNutrition?: PharmacyProduct[];
    personalCare?: PharmacyProduct[];
    firstAid?: PharmacyProduct[];
    services?: PharmacyServiceItem[];
    trustIndicators?: any[];
    promoWidgets?: any;
  } | null> {
    try {
      const res = await apiRequest<{ success?: boolean; data?: any }>(
        API_ENDPOINTS.CATALOG.PHARMACY.HOME,
        { method: 'GET', requiresAuth: false }
      );
      if (!res || !res.data) return null;
      const data = res.data;
      const banner = data.banner || data.hero || data.settings?.heroBanner || {};

      // Parse avatar images dynamically from API response
      const rawAvatars = banner.avatarImages || banner.avatars || banner.customerAvatars || data.customerAvatars;
      const avatarImages = Array.isArray(rawAvatars)
        ? rawAvatars
            .map((img: any) => resolveImageUrl(typeof img === 'string' ? img : img?.url || img?.image || ''))
            .filter((url: string) => Boolean(url))
        : undefined;

      const heroBgImage = resolveImageUrl(
        banner.bgImage || banner.image || banner.heroImage || banner.illustration || ''
      );

      const hero: PharmacyHeroData = {
        badge: banner.badge,
        badgeBn: banner.badgeBn,
        title: banner.title,
        titleBn: banner.titleBn,
        subtitle: banner.subtitle,
        subtitleBn: banner.subtitleBn,
        pharmacistBadge: banner.pharmacistBadge,
        pharmacistBadgeBn: banner.pharmacistBadgeBn,
        bgImage: heroBgImage,
        image: heroBgImage,
        heroImage: heroBgImage,
        showPromoBadge: banner.showPromoBadge,
        promoBadgePrefix: banner.promoBadgePrefix,
        promoBadgePrefixBn: banner.promoBadgePrefixBn,
        promoBadgeValue: banner.promoBadgeValue,
        promoBadgeValueBn: banner.promoBadgeValueBn,
        promoBadgeSuffix: banner.promoBadgeSuffix,
        promoBadgeSuffixBn: banner.promoBadgeSuffixBn,
        promoBadgeBg: banner.promoBadgeBg,
        ctaPrimaryLabel: banner.ctaPrimary?.label || banner.ctaPrimaryLabel,
        ctaPrimaryLabelBn: banner.ctaPrimary?.labelBn || banner.ctaPrimaryLabelBn,
        ctaPrimaryLink: banner.ctaPrimary?.link || banner.ctaPrimaryLink,
        ctaSecondaryLabel: banner.ctaSecondary?.label || banner.ctaSecondaryLabel,
        ctaSecondaryLabelBn: banner.ctaSecondary?.labelBn || banner.ctaSecondaryLabelBn,
        ctaSecondaryLink: banner.ctaSecondary?.link || banner.ctaSecondaryLink,
        trustFeatures: Array.isArray(banner.trustFeatures)
          ? banner.trustFeatures
          : Array.isArray(banner.features)
          ? banner.features
          : Array.isArray(data.trustIndicators)
          ? data.trustIndicators
          : undefined,
        bulletFeatures: Array.isArray(banner.bulletFeatures)
          ? banner.bulletFeatures
          : Array.isArray(banner.features)
          ? banner.features
          : undefined,
        avatarImages,
        avatars: avatarImages,
        trustedText: banner.trustedText || banner.trustedBy || banner.customerCountText,
        trustedTextBn: banner.trustedTextBn || banner.trustedByBn,
        rating: banner.rating || banner.ratingScore,
        reviewsText: banner.reviewsText || banner.reviewsCountText || banner.reviewsCount,
        reviewsTextBn: banner.reviewsTextBn,
      };

      const categories: PharmacyCategory[] = Array.isArray(data.categories)
        ? data.categories.map((c: any, idx: number) => ({
            id: String(c.id || c.slug || `pc-${idx}`),
            title: c.name || c.title || 'Category',
            titleBn: c.nameBn || c.titleBn,
            name: c.name || c.title,
            nameBn: c.nameBn,
            slug: c.slug,
            imageUrl: resolveImageUrl(c.image || c.imageUrl || ''),
            iconName: c.icon,
            itemsCount: c.itemsCount || c.count,
          }))
        : [];

      return {
        banner: hero,
        hero: hero,
        prescriptionBanner: data.prescriptionBanner,
        categories,
        everydayMedicines: Array.isArray(data.everydayMedicines)
          ? data.everydayMedicines.map(mapProduct)
          : [],
        motherBaby: Array.isArray(data.motherBaby)
          ? data.motherBaby.map(mapProduct)
          : [],
        medicalDevices: Array.isArray(data.medicalDevices)
          ? data.medicalDevices.map(mapProduct)
          : [],
        healthNutrition: Array.isArray(data.healthNutrition)
          ? data.healthNutrition.map(mapProduct)
          : [],
        personalCare: Array.isArray(data.personalCare)
          ? data.personalCare.map(mapProduct)
          : [],
        firstAid: Array.isArray(data.firstAid)
          ? data.firstAid.map(mapProduct)
          : [],
        services: Array.isArray(data.services) ? data.services : [],
        trustIndicators: Array.isArray(data.trustIndicators) ? data.trustIndicators : [],
        promoWidgets: data.promoWidgets,
      };
    } catch (err) {
      console.warn('[pharmacyService.getPharmacyHome] Failed:', err);
      return null;
    }
  },

  /**
   * Fetch Pharmacy Products from GET /api/ecommerce/pharmacy/products
   */
  async getProducts(filter?: {
    search?: string;
    category?: string;
    generic?: string;
    group?: string;
    page?: number;
    limit?: number;
  }): Promise<PharmacyProduct[]> {
    try {
      const queryParts: string[] = [];
      if (filter?.page) queryParts.push(`page=${filter.page}`);
      if (filter?.limit) queryParts.push(`limit=${filter.limit}`);
      if (filter?.search) queryParts.push(`search=${encodeURIComponent(filter.search)}`);
      if (filter?.category) queryParts.push(`category=${encodeURIComponent(filter.category)}`);
      if (filter?.generic) queryParts.push(`generic=${encodeURIComponent(filter.generic)}`);
      if (filter?.group) queryParts.push(`group=${encodeURIComponent(filter.group)}`);
      const query = queryParts.length > 0 ? `?${queryParts.join('&')}` : '';

      const res = await apiRequest<{ success?: boolean; products?: any[]; data?: any }>(
        `${API_ENDPOINTS.CATALOG.PHARMACY.PRODUCTS}${query}`,
        { method: 'GET', requiresAuth: false }
      );

      const list = res?.products || (Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : []);
      if (!Array.isArray(list) || list.length === 0) {
        return [];
      }

      return list.map(mapProduct);
    } catch (err) {
      console.warn('[pharmacyService.getProducts] Failed to fetch pharmacy products:', err);
      return [];
    }
  },

  /**
   * Fetch Generics from GET /api/ecommerce/pharmacy/generics
   */
  async getGenerics(filter?: { search?: string; page?: number; limit?: number }): Promise<PharmacyGeneric[]> {
    try {
      const queryParts: string[] = [];
      if (filter?.page) queryParts.push(`page=${filter.page}`);
      if (filter?.limit) queryParts.push(`limit=${filter.limit}`);
      if (filter?.search) queryParts.push(`search=${encodeURIComponent(filter.search)}`);
      const query = queryParts.length > 0 ? `?${queryParts.join('&')}` : '';

      const res = await apiRequest<{ success?: boolean; generics?: any[]; data?: any }>(
        `${API_ENDPOINTS.CATALOG.PHARMACY.GENERICS}${query}`,
        { method: 'GET', requiresAuth: false }
      );

      const list = res?.generics || (Array.isArray(res?.data) ? res.data : []);
      if (!Array.isArray(list) || list.length === 0) {
        return [];
      }

      return list.map((g: any, idx: number) => ({
        id: String(g.id || g.slug || `gen-${idx}`),
        name: g.name || g.title || 'Generic',
        nameBn: g.nameBn || g.titleBn,
        slug: g.slug,
        productsCount: g.productsCount || g.count || 0,
        description: g.description,
      }));
    } catch (err) {
      console.warn('[pharmacyService.getGenerics] Failed:', err);
      return [];
    }
  },

  /**
   * Fetch Therapeutic Groups from GET /api/ecommerce/pharmacy/groups
   */
  async getGroups(filter?: { search?: string; page?: number; limit?: number }): Promise<PharmacyGroup[]> {
    try {
      const queryParts: string[] = [];
      if (filter?.page) queryParts.push(`page=${filter.page}`);
      if (filter?.limit) queryParts.push(`limit=${filter.limit}`);
      if (filter?.search) queryParts.push(`search=${encodeURIComponent(filter.search)}`);
      const query = queryParts.length > 0 ? `?${queryParts.join('&')}` : '';

      const res = await apiRequest<{ success?: boolean; groups?: any[]; data?: any }>(
        `${API_ENDPOINTS.CATALOG.PHARMACY.GROUPS}${query}`,
        { method: 'GET', requiresAuth: false }
      );

      const list = res?.groups || (Array.isArray(res?.data) ? res.data : []);
      if (!Array.isArray(list) || list.length === 0) {
        return [];
      }

      return list.map((g: any, idx: number) => ({
        id: String(g.id || g.slug || `grp-${idx}`),
        name: g.name || g.title || 'Group',
        nameBn: g.nameBn || g.titleBn,
        slug: g.slug,
        productsCount: g.productsCount || g.count || 0,
        description: g.description,
      }));
    } catch (err) {
      console.warn('[pharmacyService.getGroups] Failed:', err);
      return [];
    }
  },

  /**
   * Submit Doctor Prescription (POST /api/ecommerce/prescriptions)
   */
  async submitPrescription(payload: PrescriptionSubmitPayload): Promise<PrescriptionSubmitResponse> {
    try {
      const img = payload.imageUrl || payload.fileUrl || payload.image;
      const phone = payload.phone || payload.contactNumber;

      const body = {
        imageUrl: img,
        fileUrl: img,
        notes: payload.notes?.trim() || '',
        deliveryAddress: payload.deliveryAddress?.trim() || '',
        phone: phone?.trim() || undefined,
        contactNumber: phone?.trim() || undefined,
        patientName: payload.patientName?.trim() || undefined,
        patientAge: payload.patientAge || undefined,
      };

      const res = await apiRequest<any>(
        API_ENDPOINTS.PRESCRIPTIONS.BASE,
        {
          method: 'POST',
          body,
          requiresAuth: true,
        }
      );

      const record: PrescriptionRecord | undefined = res?.data || res?.prescription;
      return {
        success: Boolean(res?.success),
        message: res?.message || 'প্রেসক্রিপশন সফলভাবে জমা দেওয়া হয়েছে।',
        data: record,
        prescription: record,
      };
    } catch (err: any) {
      console.warn('[pharmacyService.submitPrescription] Error:', err);
      throw err;
    }
  },

  /**
   * List Customer Submitted Prescriptions (GET /api/ecommerce/prescriptions)
   */
  async getPrescriptions(): Promise<PrescriptionRecord[]> {
    try {
      const res = await apiRequest<any>(
        API_ENDPOINTS.PRESCRIPTIONS.BASE,
        {
          method: 'GET',
          requiresAuth: true,
        }
      );
      if (Array.isArray(res?.data)) return res.data;
      if (Array.isArray(res)) return res;
      return [];
    } catch (err: any) {
      console.warn('[pharmacyService.getPrescriptions] Error:', err);
      return [];
    }
  },

  /**
   * Comprehensive Pharmacy Page Feed Aggregator
   */
  async getPharmacyPageFeed(): Promise<PharmacyPageFeed> {
    const [homeResult, productsResult, genericsResult, groupsResult] = await Promise.allSettled([
      this.getPharmacyHome(),
      this.getProducts({ limit: 40 }),
      this.getGenerics({ limit: 20 }),
      this.getGroups({ limit: 20 }),
    ]);

    const homeData = homeResult.status === 'fulfilled' ? homeResult.value : null;
    const products: PharmacyProduct[] =
      productsResult.status === 'fulfilled' ? productsResult.value : [];
    const generics: PharmacyGeneric[] =
      genericsResult.status === 'fulfilled' ? genericsResult.value : [];
    const groups: PharmacyGroup[] =
      groupsResult.status === 'fulfilled' ? groupsResult.value : [];

    // Combine categories from home and groups if available
    const categories: PharmacyCategory[] = (homeData?.categories && homeData.categories.length > 0)
      ? homeData.categories
      : groups.map((g) => ({
          id: g.id,
          title: g.name,
          titleBn: g.nameBn,
          slug: g.slug,
          itemsCount: g.productsCount,
        }));

    // Categorize products for carousel sections
    const everydayMedicines = (homeData?.everydayMedicines && homeData.everydayMedicines.length > 0)
      ? homeData.everydayMedicines
      : products.filter((p) => {
          const t = `${p.name} ${p.categoryName} ${p.therapeuticGroup || ''}`.toLowerCase();
          return (
            p.prescriptionRequired ||
            t.includes('tablet') ||
            t.includes('capsule') ||
            t.includes('syrup') ||
            t.includes('medicine') ||
            t.includes('paracetamol')
          );
        });

    const motherBaby = (homeData?.motherBaby && homeData.motherBaby.length > 0)
      ? homeData.motherBaby
      : products.filter((p) => {
          const t = `${p.name} ${p.categoryName}`.toLowerCase();
          return t.includes('baby') || t.includes('mother') || t.includes('diaper') || t.includes('infant');
        });

    const medicalDevices = (homeData?.medicalDevices && homeData.medicalDevices.length > 0)
      ? homeData.medicalDevices
      : products.filter((p) => {
          const t = `${p.name} ${p.categoryName}`.toLowerCase();
          return (
            t.includes('device') ||
            t.includes('meter') ||
            t.includes('thermometer') ||
            t.includes('bp') ||
            t.includes('pulse')
          );
        });

    const healthNutrition = (homeData?.healthNutrition && homeData.healthNutrition.length > 0)
      ? homeData.healthNutrition
      : products.filter((p) => {
          const t = `${p.name} ${p.categoryName}`.toLowerCase();
          return (
            t.includes('vitamin') ||
            t.includes('supplement') ||
            t.includes('nutrition') ||
            t.includes('calcium') ||
            t.includes('protein')
          );
        });

    return {
      hero: homeData?.banner,
      prescriptionBanner: homeData?.prescriptionBanner,
      categories,
      generics,
      groups,
      products,
      everydayMedicines: everydayMedicines.length > 0 ? everydayMedicines : products,
      motherBaby,
      medicalDevices,
      healthNutrition,
      services: homeData?.services || [],
      trustIndicators: homeData?.trustIndicators || [],
      promoWidgets: homeData?.promoWidgets,
    };
  },
};
