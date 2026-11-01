import { storage } from '../storage/storage';
import { store } from './index';
import { hydrateWishlist } from './slices/wishlistSlice';
import { wishlistApi, WishlistItem } from '../api/rtk/wishlistApi';

export type { WishlistItem };

const STORAGE_KEY = 'wishlist_items';

class WishlistStore {
  private items: WishlistItem[] = [];
  private listeners: Array<() => void> = [];

  constructor() {
    this.init();
  }

  private async init() {
    try {
      const saved = await storage.getItem(STORAGE_KEY);
      if (saved) {
        this.items = JSON.parse(saved);
        store.dispatch(hydrateWishlist(this.items.map((i) => ({ ...i }))));
        this.listeners.forEach((listener) => listener());
      }
    } catch (e) {
      console.error('WishlistStore init error:', e);
    }
  }

  private save() {
    storage.setItem(STORAGE_KEY, JSON.stringify(this.items));
    store.dispatch(hydrateWishlist(this.items.map((i) => ({ ...i }))));
  }

  getItems(): WishlistItem[] {
    return [...this.items];
  }

  isInWishlist(id: string): boolean {
    return this.items.some((i) => i.id === id);
  }

  subscribe(listener: () => void) {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notify() {
    this.save();
    this.listeners.forEach((listener) => listener());
  }

  syncFromApi(items: WishlistItem[]) {
    this.items = items.map((i) => ({ ...i }));
    this.save();
    this.listeners.forEach((listener) => listener());
  }

  toggleWishlist(item: WishlistItem) {
    const isPresent = this.isInWishlist(item.id);
    if (isPresent) {
      this.items = this.items.filter((i) => i.id !== item.id);
      // Dispatch live API DELETE /api/ecommerce/client/wishlist/:id
      store.dispatch(wishlistApi.endpoints.removeFromWishlist.initiate(item.id));
    } else {
      this.items = [...this.items, { ...item }];
      // Dispatch live API POST /api/ecommerce/client/wishlist
      store.dispatch(wishlistApi.endpoints.addToWishlist.initiate(item));
    }
    this.notify();
  }

  removeItem(id: string) {
    const item = this.items.find((i) => i.id === id);
    if (item) {
      this.toggleWishlist(item);
    } else {
      this.items = this.items.filter((i) => i.id !== id);
      this.notify();
    }
  }

  clear() {
    this.items = [];
    // Dispatch live API DELETE /api/ecommerce/client/wishlist
    store.dispatch(wishlistApi.endpoints.clearWishlist.initiate());
    this.notify();
  }
}

export const wishlistStore = new WishlistStore();
