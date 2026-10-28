/**
 * RTK Query Hooks for Reviews
 * Provides useGetReviewsQuery & useSubmitReviewMutation
 */

import { baseApi } from './baseApi';
import { reviewService, ReviewItem, SubmitReviewPayload } from '../services/review.service';

export const reviewApi = baseApi.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    getReviews: builder.query<
      ReviewItem[],
      { productId?: string; restaurantId?: string; category?: string } | void
    >({
      queryFn: async (arg) => {
        try {
          const list = await reviewService.getReviews(arg || undefined);
          return { data: list };
        } catch (error: any) {
          return {
            error: {
              status: 'CUSTOM_ERROR',
              error: error?.message || 'Failed to fetch reviews',
            },
          };
        }
      },
      providesTags: ['Reviews'],
    }),
    submitReview: builder.mutation<
      { success: boolean; data?: ReviewItem; message?: string },
      SubmitReviewPayload
    >({
      queryFn: async (payload) => {
        try {
          const result = await reviewService.submitReview(payload);
          return { data: result };
        } catch (error: any) {
          return {
            error: {
              status: 'CUSTOM_ERROR',
              error: error?.message || 'Failed to submit review',
            },
          };
        }
      },
      invalidatesTags: ['Reviews'],
    }),
  }),
});

export const { useGetReviewsQuery, useSubmitReviewMutation } = reviewApi;
