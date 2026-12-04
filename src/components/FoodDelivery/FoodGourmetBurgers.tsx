import React, { useRef, useState, useEffect } from 'react';
import {
  View,
  TouchableOpacity,
  Image,
  useWindowDimensions,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { useProduct } from '../../context/ProductContext';
import { useScrollNotifier } from '../../context/ScrollContext';
import { useFlyToCart } from '../../context/FlyToCartContext';
import { cartStore } from '../../store/cartStore';
import { useWishlist } from '../../hooks/useWishlist';
import { AppText as Text } from '../common/AppText';
import { FoodEcommerceCard } from './FoodEcommerceCard';

import { foodData } from '../../data/productsData';

export interface BurgerDishItem {
  id: string;
  name: string;
  category: string;
  price: number;
  originalPrice?: number;
  rating: number;
  reviewsCount: number;
  imageUrl: string;
  discountBadge?: string;
  isHot?: boolean;
  isOutOfStock?: boolean;
  timeTag?: string;
  prepTime?: string;
}

const BURGER_ITEMS: BurgerDishItem[] = ((foodData as any).burgerItems || foodData.fastFoodDishes || []) as BurgerDishItem[];

interface FoodGourmetBurgersProps {
  items?: BurgerDishItem[];
  onAddToCart?: (item: BurgerDishItem) => void;
  onViewAllPress?: () => void;
}

export const FoodGourmetBurgers: React.FC<FoodGourmetBurgersProps> = ({
  items,
  onAddToCart,
  onViewAllPress,
}) => {
  const { isDarkMode } = useTheme();
  const { isBangla } = useLanguage();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { openProductDetails } = useProduct();
  const { triggerFlyToCart } = useFlyToCart();
  const { registerListener } = useScrollNotifier();
  const [visibleCount, setVisibleCount] = useState<number>(4);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);
  const sectionLayoutRef = useRef<{ y: number; height: number }>({ y: 0, height: 0 });

  const displayItems = items && items.length > 0 ? items : BURGER_ITEMS;

  useEffect(() => {
    const unregister = registerListener((scrollY, viewportHeight) => {
      if (visibleCount >= displayItems.length || isLoadingMore) return;
      const { y, height } = sectionLayoutRef.current;
      if (y === 0) return;

      if (scrollY + viewportHeight >= y + height - 200) {
        setIsLoadingMore(true);
        setTimeout(() => {
          setVisibleCount((prev) => Math.min(prev + 4, displayItems.length));
          setIsLoadingMore(false);
        }, 250);
      }
    });

    return unregister;
  }, [displayItems.length, visibleCount, isLoadingMore, registerListener]);

  if (displayItems.length === 0) {
    return null;
  }

  const displayedItems = displayItems.slice(0, visibleCount);

  return (
    <View
      onLayout={(e) => {
        sectionLayoutRef.current = {
          y: e.nativeEvent.layout.y,
          height: e.nativeEvent.layout.height,
        };
      }}
      className="my-5 w-full relative"
    >
      {/* 1. Header Row */}
      <View className="flex-row items-center justify-between px-4 mb-3.5 w-full">
        <View className="flex-row items-center flex-1 min-w-0 pr-2">
          <Ionicons name="fast-food" size={24} color="#F97316" style={{ marginRight: 8 }} />
          <Text
            numberOfLines={2}
            className={`text-lg sm:text-2xl font-black tracking-tight flex-1 ${
              isDarkMode ? 'text-slate-50' : 'text-slate-900'
            }`}
          >
            Gourmet Smash Burgers, Pizza & Italian
          </Text>
        </View>

        <View className="flex-row items-center shrink-0">
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={onViewAllPress}
            className="flex-row items-center px-2 py-1"
          >
            <Text style={{ color: '#F97316' }} className="text-xs sm:text-sm font-extrabold mr-0.5">
              View All
            </Text>
            <Ionicons name="arrow-forward" size={14} color="#F97316" />
          </TouchableOpacity>
        </View>
      </View>

      {/* 2. 2-Column Vertical Grid of Cards */}
      {/* 2. 2-Column Vertical Grid of Ecommerce-Style Cards */}
      <View className="mx-4 flex-row flex-wrap justify-between gap-y-3">
        {displayedItems.map((item) => (
          <FoodEcommerceCard key={item.id} item={item} onAddToCart={onAddToCart} />
        ))}
      </View>

      {/* Loading Spinner for Infinite Scroll */}
      {isLoadingMore && (
        <View className="py-4 items-center justify-center w-full">
          <ActivityIndicator size="small" color="#F97316" />
        </View>
      )}
    </View>
  );
};
