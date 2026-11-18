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

      {/* 3. 2-Column Vertical Grid of Cards (necha nech, site by site na) */}
      <View className="mx-4 flex-row flex-wrap justify-between gap-y-3.5">
        {displayedItems.map((item) => {
          const isFaved = isWishlisted(item.id);
          return (
            <TouchableOpacity
              key={item.id}
              activeOpacity={0.92}
              onPress={() =>
                openProductDetails({
                  id: item.id,
                  title: item.name,
                  price: `৳${item.price}`,
                  oldPrice: item.originalPrice ? `৳${item.originalPrice}` : undefined,
                  imageUrl: item.imageUrl,
                  category: 'Food delivery',
                  rating: item.rating,
                  reviewsCount: item.reviewsCount,
                  discountBadge: item.discountBadge,
                  status: item.isOutOfStock ? 'Stock Out' : 'In Stock',
                })
              }
              style={{
                width: '48.5%',
                borderRadius: 18,
                backgroundColor: isDarkMode ? '#1E293B' : '#FFFFFF',
                borderWidth: 1,
                borderColor: isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)',
              }}
              className="flex-col justify-between overflow-hidden relative shadow-md shrink-0"
            >
              {/* Full Width Top Image */}
              <View
                style={{
                  width: '100%',
                  height: 145,
                  borderTopLeftRadius: 18,
                  borderTopRightRadius: 18,
                  overflow: 'hidden',
                  position: 'relative',
                }}
                className="bg-slate-100 dark:bg-slate-800"
              >
                <Image
                  source={{ uri: item.imageUrl }}
                  style={{ width: '100%', height: '100%' }}
                  resizeMode="cover"
                />

                {/* Top Left Ribbon Badges */}
                <View className="absolute top-0 left-2 flex-row items-start gap-1 z-10">
                  {item.discountBadge && (
                    <View className="bg-[#E11D48] px-2 py-0.5 rounded-b-md shadow-xs">
                      <Text className="text-white text-[10px] font-black leading-tight text-center">
                        {item.discountBadge}
                      </Text>
                    </View>
                  )}
                  {item.isHot && (
                    <View className="bg-[#FF6B00] px-1.5 py-0.5 rounded-b-md shadow-xs items-center">
                      <Ionicons name="flame" size={10} color="#FFFFFF" />
                      <Text className="text-white text-[9px] font-black uppercase leading-tight">
                        HOT
                      </Text>
                    </View>
                  )}
                </View>

                {/* Top Right Heart Wishlist Button */}
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() =>
                    toggleWishlist({
                      id: item.id,
                      title: item.name,
                      price: item.price,
                      image: item.imageUrl,
                    })
                  }
                  style={{ backgroundColor: 'rgba(255, 255, 255, 0.92)' }}
                  className="w-7 h-7 sm:w-8 sm:h-8 rounded-full items-center justify-center shadow-xs absolute top-2 right-2 z-10"
                >
                  <Ionicons
                    name={isFaved ? 'heart' : 'heart-outline'}
                    size={15}
                    color={isFaved ? '#EF4444' : '#64748B'}
                  />
                </TouchableOpacity>
              </View>

              {/* Card Content Section */}
              <View className="p-3 flex-1 flex-col justify-between">
                {/* Stock Out Tag */}
                {item.isOutOfStock ? (
                  <View className="flex-row items-center gap-1 mb-1">
                    <View className="border border-red-200 bg-red-50 px-2 py-0.5 rounded-md">
                      <Text className="text-red-600 text-[10px] font-black">
                        Stock Out
                      </Text>
                    </View>
                  </View>
                ) : null}

                {/* Title & Info */}
                <View className="my-0.5">
                  <Text
                    numberOfLines={2}
                    className={`text-xs sm:text-sm font-black leading-4 mb-0.5 ${
                      isDarkMode ? 'text-slate-50' : 'text-slate-900'
                    }`}
                  >
                    {isBangla && (item as any).nameBn ? (item as any).nameBn : item.name}
                  </Text>

                  <Text className="text-slate-400 text-[10px] font-semibold">
                    {item.category}
                  </Text>
                </View>

                {/* Pricing & Add Button with Fly Animation */}
                <View className="flex-row items-center justify-between mt-2 pt-1.5 border-t border-slate-100 dark:border-slate-800">
                  <View className="justify-center">
                    {item.originalPrice && (
                      <Text className="text-slate-400 text-[10px] line-through">
                        ৳{item.originalPrice}
                      </Text>
                    )}
                    <Text
                      className={`text-sm sm:text-base font-black ${
                        isDarkMode ? 'text-slate-50' : 'text-slate-900'
                      }`}
                    >
                      ৳{item.price}
                    </Text>
                  </View>

                  {item.isOutOfStock ? (
                    <View className="border border-amber-400 bg-amber-50 px-2.5 py-1 rounded-full">
                      <Text className="text-amber-800 text-[10px] font-bold">
                        Stock Out
                      </Text>
                    </View>
                  ) : (
                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={(e) => {
                        e?.stopPropagation?.();
                        const pageX = e.nativeEvent.pageX || 100;
                        const pageY = e.nativeEvent.pageY || 200;
                        triggerFlyToCart({
                          startX: pageX - 18,
                          startY: pageY - 18,
                          imageUrl: item.imageUrl,
                          onComplete: () => {
                            cartStore.addItem({
                              id: item.id,
                              name: item.name,
                              price: item.price,
                              originalPrice: item.originalPrice,
                              image: item.imageUrl,
                            });
                            onAddToCart?.(item);
                          },
                        });
                      }}
                      className="border border-[#FF6B00] bg-orange-50 active:bg-orange-100 px-3 py-1.5 rounded-full flex-row items-center gap-1 shadow-xs"
                    >
                      <Ionicons name="cart-outline" size={13} color="#FF6B00" />
                      <Text style={{ color: '#FF6B00' }} className="text-xs font-black">
                        + Add
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>

                {/* Rating Row */}
                <View className="flex-row items-center gap-1 mt-1.5">
                  <Ionicons name="star" size={11} color="#F59E0B" />
                  <Text
                    className={`font-extrabold text-[11px] ${
                      isDarkMode ? 'text-slate-200' : 'text-slate-900'
                    }`}
                  >
                    {item.rating}
                  </Text>
                  <Text className="text-slate-400 font-semibold text-[10px]">
                    ({item.reviewsCount})
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
          );
        })}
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
