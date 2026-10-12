/**
 * Wishlist Redux Slice
 */

import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { storage } from '../../storage/storage';

export interface WishlistItem {
  id: string;
  name: string;
  price: number;
  image: string;
  inStock: boolean;
}

export interface WishlistState {
  items: WishlistItem[];
}

const initialState: WishlistState = {
  items: [],
};

export const wishlistSlice = createSlice({
  name: 'wishlist',
  initialState,
  reducers: {
    hydrateWishlist: (state, action: PayloadAction<WishlistItem[]>) => {
      state.items = action.payload;
    },
    toggleWishlist: (state, action: PayloadAction<WishlistItem>) => {
      const exists = state.items.some((i) => i.id === action.payload.id);
      if (exists) {
        state.items = state.items.filter((i) => i.id !== action.payload.id);
      } else {
        state.items.push(action.payload);
      }
      storage.setItem('wishlist_items', JSON.stringify(state.items));
    },
    clearWishlist: (state) => {
      state.items = [];
      storage.setItem('wishlist_items', JSON.stringify([]));
    },
  },
});

export const { hydrateWishlist, toggleWishlist, clearWishlist } = wishlistSlice.actions;

export const selectWishlistItems = (state: { wishlist: WishlistState }) => state.wishlist.items;
export const selectIsInWishlist = (id: string) => (state: { wishlist: WishlistState }) =>
  state.wishlist.items.some((item) => item.id === id);

export default wishlistSlice.reducer;
