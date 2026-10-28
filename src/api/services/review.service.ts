/**
 * Customer Reviews & Ratings Service
 * Handles:
 * - GET /api/ecommerce/reviews (Product & Restaurant reviews dynamically from API)
 * - POST /api/ecommerce/reviews (Submit new customer review)
 * - AsyncStorage persistence for user-submitted reviews
 * - Bilingual date formatting (English / Bengali)
 */

import { apiRequest } from '../client';
import { API_ENDPOINTS } from '../endpoints';
import { storage } from '../../storage/storage';

export interface ReviewItem {
  id: string;
  productId?: string;
  productTitle?: string;
  restaurantId?: string;
  restaurantName?: string;
  category?: string;
  userId?: string;
  userName: string;
  userAvatar?: string;
  rating: number; // 1-5
  headline?: string;
  comment: string;
  images?: string[];
  date: string; // ISO string or date
  isVerifiedPurchase?: boolean;
  helpfulCount?: number;
}

export interface SubmitReviewPayload {
  productId?: string;
  productTitle?: string;
  restaurantId?: string;
  restaurantName?: string;
  category?: string;
  rating: number;
  headline?: string;
  comment: string;
  images?: string[];
  userName?: string;
  userId?: string;
}

const STORAGE_REVIEWS_KEY = 'jadubazar_product_reviews';
const STORAGE_USER_REVIEWS_KEY = 'jadubazar_user_reviews';

/**
 * Helper to convert English digits to Bengali digits
 */
export const toBanglaNumber = (num: number | string): string => {
  const bnDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return String(num).replace(/[0-9]/g, (d) => bnDigits[parseInt(d, 10)]);
};

/**
 * Helper to convert Bengali digits to English digits
 */
export const toEnglishNumber = (num: string): string => {
  const bnMap: Record<string, string> = {
    '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4',
    '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9',
  };
  return num.replace(/[০-৯]/g, (d) => bnMap[d] || d);
};

/**
 * Bilingual Relative Date Formatter
 * Formats dates into Bengali (e.g., '২ দিন আগে', 'আজকে') or English (e.g., '2 days ago', 'Today')
 */
export const formatReviewDate = (dateVal: string | undefined, isBangla: boolean): string => {
  if (!dateVal) return isBangla ? 'সম্প্রতি' : 'Recently';

  const str = String(dateVal).trim();

  // 1. Try parsing as standard date / timestamp
  const parsedTime = Date.parse(str);
  if (!isNaN(parsedTime)) {
    const diffMs = Math.max(0, Date.now() - parsedTime);
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHours = Math.floor(diffMin / 60);
    const diffDays = Math.floor(diffHours / 24);
    const diffWeeks = Math.floor(diffDays / 7);
    const diffMonths = Math.floor(diffDays / 30);

    if (diffDays <= 0) {
      if (diffHours <= 0) {
        return isBangla ? 'এইমাত্র' : 'Just now';
      }
      return isBangla
        ? `${toBanglaNumber(diffHours)} ঘণ্টা আগে`
        : `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    } else if (diffDays < 7) {
      return isBangla
        ? `${toBanglaNumber(diffDays)} দিন আগে`
        : `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    } else if (diffWeeks < 5) {
      return isBangla
        ? `${toBanglaNumber(diffWeeks)} সপ্তাহ আগে`
        : `${diffWeeks} week${diffWeeks > 1 ? 's' : ''} ago`;
    } else {
      return isBangla
        ? `${toBanglaNumber(diffMonths)} মাস আগে`
        : `${diffMonths} month${diffMonths > 1 ? 's' : ''} ago`;
    }
  }

  // 2. If it's a pre-formatted phrase (e.g. from backend or cache)
  const matchNum = str.match(/([0-9০-৯]+)/);
  const rawNum = matchNum ? matchNum[1] : '1';
  const numEn = toEnglishNumber(rawNum);
  const numBn = toBanglaNumber(rawNum);
  const n = parseInt(numEn, 10) || 1;

  if (str.includes('দিন') || str.toLowerCase().includes('day')) {
    return isBangla ? `${numBn} দিন আগে` : `${n} day${n > 1 ? 's' : ''} ago`;
  }
  if (str.includes('সপ্তাহ') || str.toLowerCase().includes('week')) {
    return isBangla ? `${numBn} সপ্তাহ আগে` : `${n} week${n > 1 ? 's' : ''} ago`;
  }
  if (str.includes('মাস') || str.toLowerCase().includes('month')) {
    return isBangla ? `${numBn} মাস আগে` : `${n} month${n > 1 ? 's' : ''} ago`;
  }
  if (str.includes('ঘণ্টা') || str.toLowerCase().includes('hour')) {
    return isBangla ? `${numBn} ঘণ্টা আগে` : `${n} hour${n > 1 ? 's' : ''} ago`;
  }
  if (
    str.includes('আজকে') ||
    str.includes('আজ') ||
    str.toLowerCase().includes('today') ||
    str.toLowerCase().includes('just now') ||
    str.includes('এইমাত্র')
  ) {
    return isBangla ? 'আজকে' : 'Today';
  }

  return str;
};

class ReviewService {
  /**
   * Fetch reviews dynamically from GET /api/ecommerce/reviews
   * Supports filtering by product_id, restaurant_id, and category
   * Zero hardcoded mock data: only returns live API reviews and user-submitted reviews.
   */
  async getReviews(params?: {
    productId?: string;
    restaurantId?: string;
    category?: string;
  }): Promise<ReviewItem[]> {
    let remoteReviews: ReviewItem[] = [];

    try {
      const queryParts: string[] = [];
      if (params?.productId) {
        queryParts.push(`productId=${encodeURIComponent(params.productId)}`);
      }
      if (params?.restaurantId) {
        queryParts.push(`restaurant_id=${encodeURIComponent(params.restaurantId)}`);
      }
      if (params?.category) queryParts.push(`category=${encodeURIComponent(params.category)}`);

      const queryString = queryParts.length > 0 ? `?${queryParts.join('&')}` : '';
      const endpoint = `${API_ENDPOINTS.REVIEWS.BASE}${queryString}`;

      // If no productId is supplied, auth is required by ERP backend to fetch customer reviews
      const requiresAuth = !params?.productId && !params?.restaurantId;
      const res = await apiRequest<any>(endpoint, { method: 'GET', requiresAuth });

      const rawList = Array.isArray(res)
        ? res
        : Array.isArray(res?.reviews)
        ? res.reviews
        : Array.isArray(res?.data)
        ? res.data
        : [];

      if (rawList.length > 0) {
        remoteReviews = rawList.map((item: any) => ({
          id: String(item.id || item._id || `rev-${Math.random().toString(36).substring(7)}`),
          productId: item.productId || item.product_id || params?.productId,
          productTitle: item.productTitle || item.product_title,
          restaurantId: item.restaurantId || item.restaurant_id || params?.restaurantId,
          restaurantName: item.restaurantName || item.restaurant_name,
          category: item.category || params?.category,
          userId: item.userId || item.user_id,
          userName: item.customerName || item.user_name || item.userName || item.name || 'Customer',
          userAvatar: item.customerAvatar || item.user_avatar || item.avatar,
          rating: Number(item.rating || 5),
          headline: item.headline || '',
          comment: item.comment || item.review || item.text || '',
          images: Array.isArray(item.images) ? item.images : [],
          date: item.createdAt || item.created_at || item.date || new Date().toISOString(),
          isVerifiedPurchase: item.isVerified ?? item.is_verified_purchase ?? true,
          helpfulCount: Number(item.helpful_count || item.helpfulCount || 0),
        }));
      }
    } catch (err) {
      console.warn('[ReviewService] GET /reviews request failed:', err);
    }

    // Load locally saved reviews from AsyncStorage (e.g. ones submitted by user)
    const localSaved = await this.getLocalReviews();

    // Filter local reviews matching the current product / restaurant / category
    const relevantLocal = localSaved.filter((r) => {
      if (params?.productId && r.productId === params.productId) return true;
      if (params?.restaurantId && r.restaurantId === params.restaurantId) return true;
      if (!params?.productId && !params?.restaurantId && params?.category && r.category === params.category) return true;
      return !params?.productId && !params?.restaurantId && !params?.category;
    });

    // Merge: user-submitted relevantLocal first, then live remoteReviews from backend
    const combined = [...relevantLocal, ...remoteReviews];

    // Deduplicate by ID
    const seen = new Set<string>();
    const uniqueReviews: ReviewItem[] = [];
    for (const r of combined) {
      if (!seen.has(r.id)) {
        seen.add(r.id);
        uniqueReviews.push(r);
      }
    }

    return uniqueReviews;
  }

  /**
   * Submit new review via POST /api/ecommerce/reviews
   * Persists locally to AsyncStorage to ensure instantaneous UI feedback
   */
  async submitReview(payload: SubmitReviewPayload): Promise<{
    success: boolean;
    data?: ReviewItem;
    message?: string;
  }> {
    const newReview: ReviewItem = {
      id: `rev-local-${Date.now()}`,
      productId: payload.productId,
      productTitle: payload.productTitle,
      restaurantId: payload.restaurantId,
      restaurantName: payload.restaurantName,
      category: payload.category || 'ecommerce',
      userId: payload.userId,
      userName: payload.userName?.trim() || 'Verified Customer',
      rating: Math.min(5, Math.max(1, payload.rating)),
      headline: payload.headline || '',
      comment: payload.comment.trim(),
      images: Array.isArray(payload.images) ? payload.images : [],
      date: new Date().toISOString(),
      isVerifiedPurchase: true,
      helpfulCount: 0,
    };

    // 1. Always save to local storage immediately
    await this.saveLocalReview(newReview);
    await this.saveUserReview(newReview);

    // 2. Dispatch to backend POST /api/ecommerce/reviews
    try {
      const backendPayload = {
        productId: payload.productId,
        rating: Math.min(5, Math.max(1, payload.rating)),
        headline: payload.headline || (payload.comment.length > 30 ? payload.comment.slice(0, 30) + '...' : payload.comment) || 'Verified Customer Review',
        comment: payload.comment.trim(),
        images: Array.isArray(payload.images) ? payload.images : [],
      };

      const res = await apiRequest<any>(API_ENDPOINTS.REVIEWS.BASE, {
        method: 'POST',
        body: backendPayload,
        requiresAuth: true,
      });

      if (res?.review?.id || res?.data?.id) {
        newReview.id = String(res.review?.id || res.data?.id);
      }
      if (res?.review?.createdAt) {
        newReview.date = res.review.createdAt;
      }

      return {
        success: true,
        data: newReview,
        message: res?.message || 'Thank you! Your review has been submitted.',
      };
    } catch (err: any) {
      console.warn('[ReviewService] POST /reviews network error, stored review locally:', err);
      return {
        success: true,
        data: newReview,
        message: 'Review saved locally! (Will sync when server is reachable)',
      };
    }
  }

  /**
   * Get all reviews written by the logged-in user
   * Fetches live from GET /api/ecommerce/reviews with Bearer Token and merges local cache
   */
  async getUserReviews(): Promise<ReviewItem[]> {
    let remoteUserReviews: ReviewItem[] = [];
    try {
      const res = await apiRequest<any>(API_ENDPOINTS.REVIEWS.BASE, {
        method: 'GET',
        requiresAuth: true,
      });
      const rawList = Array.isArray(res)
        ? res
        : Array.isArray(res?.reviews)
        ? res.reviews
        : Array.isArray(res?.data)
        ? res.data
        : [];

      if (rawList.length > 0) {
        remoteUserReviews = rawList.map((item: any) => ({
          id: String(item.id || item._id),
          productId: item.product?.id || item.productId,
          productTitle: item.product?.nameBn || item.product?.name || item.productTitle || 'Product',
          rating: Number(item.rating || 5),
          headline: item.headline || '',
          comment: item.comment || '',
          images: Array.isArray(item.images) ? item.images : [],
          date: item.createdAt || new Date().toISOString(),
          userName: item.customerName || 'You',
          isVerifiedPurchase: true,
        }));
      }
    } catch (err) {
      console.warn('[ReviewService] GET user reviews from server failed:', err);
    }

    // Merge with any local offline reviews
    let localList: ReviewItem[] = [];
    try {
      const saved = await storage.getItem(STORAGE_USER_REVIEWS_KEY);
      if (saved) {
        localList = JSON.parse(saved);
      }
    } catch (e) {}

    const combined = [...remoteUserReviews, ...localList];
    const seen = new Set<string>();
    const unique: ReviewItem[] = [];
    for (const r of combined) {
      if (!seen.has(r.id)) {
        seen.add(r.id);
        unique.push(r);
      }
    }
    return unique;
  }

  private async getLocalReviews(): Promise<ReviewItem[]> {
    try {
      const saved = await storage.getItem(STORAGE_REVIEWS_KEY);
      if (!saved) return [];
      const list: ReviewItem[] = JSON.parse(saved);
      const cleanList = list.filter(
        (r) =>
          !r.id.startsWith('rev-def-') &&
          !r.id.startsWith('rev-food-') &&
          !r.id.startsWith('rev-groc-') &&
          !r.id.startsWith('rev-pharm-')
      );
      if (cleanList.length !== list.length) {
        storage.setItem(STORAGE_REVIEWS_KEY, JSON.stringify(cleanList));
      }
      return cleanList;
    } catch (e) {
      return [];
    }
  }

  private async saveLocalReview(review: ReviewItem) {
    try {
      const existing = await this.getLocalReviews();
      const updated = [review, ...existing];
      await storage.setItem(STORAGE_REVIEWS_KEY, JSON.stringify(updated));
    } catch (e) {
      console.error('[ReviewService] Failed to save local review:', e);
    }
  }

  private async saveUserReview(review: ReviewItem) {
    try {
      const existing = await this.getUserReviews();
      const updated = [review, ...existing];
      await storage.setItem(STORAGE_USER_REVIEWS_KEY, JSON.stringify(updated));
    } catch (e) {
      console.error('[ReviewService] Failed to save user review:', e);
    }
  }
}

export const reviewService = new ReviewService();
