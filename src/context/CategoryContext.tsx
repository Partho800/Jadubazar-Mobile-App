import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { storage } from '../storage/storage';
import { apiRequest } from '../api/client';
import { API_ENDPOINTS } from '../api/endpoints';

export type CategoryType = 'ecommerce' | 'grocery' | 'food' | 'pharmacy' | 'services';

export interface SubHeaderTabItem {
  id: string;
  label: string;
  labelBn?: string;
  href?: string;
  color?: string;
  enabled?: boolean;
  order?: number;
  isPostLoginLanding?: boolean;
  isComingSoon?: boolean;
  comingSoonMessage?: string;
  comingSoonMessageBn?: string;
}

export const CATEGORY_COLORS: Record<string, string> = {
  ecommerce: '#2563EB',
  grocery: '#059669',
  food: '#FF6B00',
  pharmacy: '#009689',
  services: '#432DD7',
};

const STORAGE_KEY = 'activeCategory';

const VALID_CATEGORIES = ['ecommerce', 'grocery', 'food', 'pharmacy', 'services'];

const ROUTE_TO_VERTICAL: Record<string, string> = {
  '/e-commerce': 'ecommerce',
  '/ecommerce': 'ecommerce',
  '/grocery': 'grocery',
  '/food': 'food',
  '/pharmacy': 'pharmacy',
  '/services': 'services',
};

const resolveLandingVertical = (landing?: { vertical?: string; route?: string } | null): string | null => {
  if (!landing) return null;
  const v = landing.vertical?.trim().toLowerCase();
  if (v && VALID_CATEGORIES.includes(v)) return v;
  const r = landing.route?.trim().toLowerCase();
  if (r && ROUTE_TO_VERTICAL[r]) return ROUTE_TO_VERTICAL[r];
  return null;
};

const getInitialCategory = (): string => {
  // On mobile (React Native / Expo Go), window.localStorage does not exist.
  // We always start with 'ecommerce' and load the saved value asynchronously
  // in the CategoryProvider useEffect via AsyncStorage (storage.getItem).
  return 'ecommerce';
};

interface CategoryContextType {
  activeCategory: string;
  setActiveCategory: (category: string) => void;
  activeSubCategory: string | null;
  setActiveSubCategory: (subCategory: string | null) => void;
  activeCategoryColor: string;
  isCategorySheetOpen: boolean;
  setIsCategorySheetOpen: (open: boolean) => void;
  openCategorySheet: () => void;
  closeCategorySheet: () => void;
  isCategoryLoading: boolean;
  subHeaderTabs: SubHeaderTabItem[];
  applyPostLoginLanding: (landing?: { vertical?: string; route?: string } | null) => boolean;
  refreshStorefrontNavigation: () => Promise<string | null>;
}

const CategoryContext = createContext<CategoryContextType | undefined>(undefined);

export const CategoryProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [activeCategory, setActiveCategoryState] = useState<string>(getInitialCategory);
  const [activeSubCategory, setActiveSubCategory] = useState<string | null>(null);
  const [isCategorySheetOpen, setIsCategorySheetOpen] = useState<boolean>(false);
  const [isCategoryLoading, setIsCategoryLoading] = useState<boolean>(false);
  const [subHeaderTabs, setSubHeaderTabs] = useState<SubHeaderTabItem[]>([]);

  const setActiveCategory = React.useCallback((category: string) => {
    setActiveCategoryState(category);
    setActiveSubCategory(null); // Reset subcategory when category changes
    setIsCategoryLoading(false);
    // Persist via cross-platform AsyncStorage wrapper (works on mobile & web)
    storage.setItem(STORAGE_KEY, category);
  }, []);

  const applyPostLoginLanding = React.useCallback(
    (landing?: { vertical?: string; route?: string } | null): boolean => {
      const target = resolveLandingVertical(landing);
      if (target) {
        setActiveCategory(target);
        return true;
      }
      return false;
    },
    [setActiveCategory]
  );

  const refreshStorefrontNavigation = React.useCallback(async (): Promise<string | null> => {
    try {
      const res = await apiRequest<any>(`${API_ENDPOINTS.NAVIGATION.HEADER}?platform=mobile`, {
        method: 'GET',
      });
      if (res?.success && Array.isArray(res?.data)) {
        const sorted = [...res.data]
          .filter((item: any) => item && item.enabled !== false && item.active !== false)
          .sort((a: any, b: any) => (a.order ?? 99) - (b.order ?? 99));
        setSubHeaderTabs(sorted);
      }
      const target = resolveLandingVertical(res?.postLoginLanding);
      if (target) return target;
    } catch {
      // Fallback silently to default/local state
    }

    try {
      const landingRes = await apiRequest<any>(`${API_ENDPOINTS.NAVIGATION.LANDING}?platform=mobile`, {
        method: 'GET',
      });
      if (landingRes?.success && Array.isArray(landingRes?.subHeaderCategories)) {
        const sorted = [...landingRes.subHeaderCategories]
          .filter((item: any) => item && item.enabled !== false)
          .sort((a: any, b: any) => (a.order ?? 99) - (b.order ?? 99))
          .map((item: any) => ({
            id: item.id,
            label: item.name || item.id,
            labelBn: item.nameBn || item.name || item.id,
            enabled: item.enabled,
            order: item.order,
            isPostLoginLanding: item.isPostLoginLanding,
          }));
        setSubHeaderTabs((prev) => (prev.length > 0 ? prev : sorted));
      }
      return resolveLandingVertical(landingRes);
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    (async () => {
      const saved = await storage.getItem(STORAGE_KEY);
      if (isMounted && saved && VALID_CATEGORIES.includes(saved)) {
        setActiveCategoryState(saved);
      }
      const remoteLanding = await refreshStorefrontNavigation();
      if (isMounted && remoteLanding) {
        setActiveCategoryState(remoteLanding);
      }
    })();
    return () => {
      isMounted = false;
    };
  }, [refreshStorefrontNavigation]);

  const openCategorySheet = React.useCallback(() => setIsCategorySheetOpen(true), []);
  const closeCategorySheet = React.useCallback(() => setIsCategorySheetOpen(false), []);

  const activeCategoryColor = CATEGORY_COLORS[activeCategory] || '#2563EB';

  const contextValue = React.useMemo(
    () => ({
      activeCategory,
      setActiveCategory,
      activeSubCategory,
      setActiveSubCategory,
      activeCategoryColor,
      isCategorySheetOpen,
      setIsCategorySheetOpen,
      openCategorySheet,
      closeCategorySheet,
      isCategoryLoading,
      subHeaderTabs,
      applyPostLoginLanding,
      refreshStorefrontNavigation,
    }),
    [
      activeCategory,
      setActiveCategory,
      activeSubCategory,
      setActiveSubCategory,
      activeCategoryColor,
      isCategorySheetOpen,
      openCategorySheet,
      closeCategorySheet,
      isCategoryLoading,
      subHeaderTabs,
      applyPostLoginLanding,
      refreshStorefrontNavigation,
    ]
  );

  return (
    <CategoryContext.Provider value={contextValue}>
      {children}
    </CategoryContext.Provider>
  );
};

export const useCategory = (): CategoryContextType => {
  const context = useContext(CategoryContext);
  if (!context) {
    return {
      activeCategory: 'ecommerce',
      setActiveCategory: () => {},
      activeSubCategory: null,
      setActiveSubCategory: () => {},
      activeCategoryColor: '#2563EB',
      isCategorySheetOpen: false,
      setIsCategorySheetOpen: () => {},
      openCategorySheet: () => {},
      closeCategorySheet: () => {},
      isCategoryLoading: false,
      subHeaderTabs: [],
      applyPostLoginLanding: () => false,
      refreshStorefrontNavigation: async () => null,
    };
  }
  return context;
};

