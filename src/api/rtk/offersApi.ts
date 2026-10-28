/**
 * Promotional Offers & Coupons Vertical RTK Query Endpoints
 */

import { baseApi } from './baseApi';
import { API_ENDPOINTS } from '../endpoints';

export interface OfferItem {
  id: string;
  code: string;
  title: string;
  titleBn?: string;
  description: string;
  descriptionBn?: string;
  discountVal?: string;
  discountSub?: string;
  discountType?: 'percentage' | 'fixed' | 'shipping' | string;
  discountValue?: number | string;
  categoryTag?: string;
  categoryKey?: 'all' | 'ecommerce' | 'grocery' | 'food' | 'pharmacy' | 'services' | string;
  minOrder?: string | number;
  maxDiscount?: string | number;
  expiry?: string;
  expiryDate?: string;
  leftBgColor?: string;
  imageUrl?: string;
  image?: string;
  isActive?: boolean;
  terms?: string[];
  termsBn?: string[];
  [key: string]: any;
}

export interface OffersResponse {
  success?: boolean;
  offers?: OfferItem[];
  data?: OfferItem[] | { offers?: OfferItem[]; stats?: any; banner?: any };
  stats?: {
    activeOffersCount?: number;
    totalSavings?: string | number;
    totalSavingsText?: string;
  };
  banner?: any;
  [key: string]: any;
}

export const offersApi = baseApi.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    getOffers: builder.query<OffersResponse, { category?: string; search?: string } | void>({
      query: (params) => {
        const queryParts: string[] = [];
        if (params?.category && params.category !== 'all') {
          queryParts.push(`category=${encodeURIComponent(params.category)}`);
        }
        if (params?.search) {
          queryParts.push(`search=${encodeURIComponent(params.search)}`);
        }
        const qs = queryParts.length > 0 ? `?${queryParts.join('&')}` : '';
        return {
          url: `${API_ENDPOINTS.OFFERS}${qs}`,
          method: 'GET',
        };
      },
      providesTags: ['Offers'],
    }),
  }),
});

export const { useGetOffersQuery } = offersApi;
