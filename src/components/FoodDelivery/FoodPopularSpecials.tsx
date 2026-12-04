import React, { useRef, useState, useEffect } from 'react';
import {
  View,
  TouchableOpacity,
  Image,
  ScrollView,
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

export interface FoodDishItem {
  id: string;
  name: string;
  category: string;
  filterCategory?: 'platters' | 'breakfast' | 'evening';
  price: number;
  originalPrice?: number;
  rating: number;
  reviewsCount: number;
  imageUrl: string;
  discountBadge?: string;
  isHot?: boolean;
  isPreOrder?: boolean;
  isOutOfStock?: boolean;
  timeTag?: string;
  prepTime?: string;
}

const SPECIAL_DISHES: FoodDishItem[] = (foodData.specialDishes as FoodDishItem[]) || [];

const FILTER_PILLS = [
  { id: 'f1', label: 'All Dishes', iconName: 'restaurant-outline' },
  { id: 'f2', label: 'Platters', iconName: 'ribbon-outline' },
  { id: 'f3', label: 'Breakfast', iconName: 'cafe-outline' },
  { id: 'f4', label: 'Evening Specials', iconName: 'fast-food-outline' },
];

interface FoodPopularSpecialsProps {
  dishes?: FoodDishItem[];
  onAddToCart?: (item: FoodDishItem) => void;
  onViewAllPress?: () => void;
}

export const FoodPopularSpecials: React.FC<FoodPopularSpecialsProps> = ({
  dishes,
  onAddToCart,
  onViewAllPress,
}) => {
  const { isDarkMode } = useTheme();
  const { isBangla } = useLanguage();
  const { openProductDetails } = useProduct();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { triggerFlyToCart } = useFlyToCart();
  const { registerListener } = useScrollNotifier();
  const [activeFilter, setActiveFilter] = useState('f1');
  const [visibleCount, setVisibleCount] = useState<number>(4);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);
  const sectionLayoutRef = useRef<{ y: number; height: number }>({ y: 0, height: 0 });

  const sourceDishes = dishes && dishes.length > 0 ? dishes : SPECIAL_DISHES;

  const filteredDishes = sourceDishes.filter((dish) => {
    if (activeFilter === 'f2') return dish.filterCategory === 'platters';
    if (activeFilter === 'f3') return dish.filterCategory === 'breakfast';
    if (activeFilter === 'f4') return dish.filterCategory === 'evening';
    return true;
  });

  useEffect(() => {
    const unregister = registerListener((scrollY, viewportHeight) => {
      if (visibleCount >= filteredDishes.length || isLoadingMore) return;
      const { y, height } = sectionLayoutRef.current;
      if (y === 0) return;

      if (scrollY + viewportHeight >= y + height - 200) {
        setIsLoadingMore(true);
        setTimeout(() => {
          setVisibleCount((prev) => Math.min(prev + 4, filteredDishes.length));
          setIsLoadingMore(false);
        }, 250);
      }
    });

    return unregister;
  }, [filteredDishes.length, visibleCount, isLoadingMore, registerListener]);

  if (sourceDishes.length === 0) {
    return null;
  }

  const displayedItems = filteredDishes.slice(0, visibleCount);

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
          <Ionicons name="flame" size={24} color="#FF6B00" style={{ marginRight: 8 }} />
          <Text
            numberOfLines={2}
            className={`text-lg sm:text-2xl font-black tracking-tight flex-1 ${
              isDarkMode ? 'text-slate-50' : 'text-slate-900'
            }`}
          >
            Popular Dishes & Chef Specials
          </Text>
        </View>

        <View className="flex-row items-center shrink-0">
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={onViewAllPress}
            className="flex-row items-center px-2 py-1"
          >
            <Text style={{ color: '#FF6B00' }} className="text-xs sm:text-sm font-extrabold mr-0.5">
              View All
            </Text>
            <Ionicons name="arrow-forward" size={14} color="#FF6B00" />
          </TouchableOpacity>
        </View>
      </View>

      {/* 2. Filter Pills Row */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        className="px-4 mb-4"
        contentContainerStyle={{ paddingRight: 16 }}
      >
        {FILTER_PILLS.map((pill) => {
          const isActive = activeFilter === pill.id;
          return (
            <TouchableOpacity
              key={pill.id}
              activeOpacity={0.8}
              onPress={() => {
                setActiveFilter(pill.id);
                setVisibleCount(4);
              }}
              style={{
                backgroundColor: isActive ? '#FF6B00' : isDarkMode ? '#1E293B' : '#FFFFFF',
                borderColor: isActive ? '#FF6B00' : isDarkMode ? '#334155' : '#E2E8F0',
                marginRight: 10,
              }}
              className="px-4 py-2 rounded-full border shadow-xs flex-row items-center gap-1.5"
            >
              <Ionicons
                name={pill.iconName as any}
                size={16}
                color={isActive ? '#FFFFFF' : '#FF6B00'}
              />
              <Text
                className={`text-xs sm:text-sm font-black ${
                  isActive ? 'text-white' : isDarkMode ? 'text-slate-200' : 'text-slate-800'
                }`}
              >
                {pill.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* 3. 2-Column Vertical Grid of Ecommerce-Style Cards */}
      <View className="mx-4 flex-row flex-wrap justify-between gap-y-3">
        {displayedItems.map((item) => (
          <FoodEcommerceCard key={item.id} item={item} onAddToCart={onAddToCart} />
        ))}
      </View>

      {/* Loading Spinner for Infinite Scroll */}
      {isLoadingMore && (
        <View className="py-4 items-center justify-center w-full">
          <ActivityIndicator size="small" color="#FF6B00" />
        </View>
      )}
    </View>
  );
};
