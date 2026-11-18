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

import { foodData } from '../../data/productsData';

export interface PreOrderPlatterItem {
  id: string;
  name: string;
  category: string;
  price: number;
  originalPrice?: number;
  rating: number;
  reviewsCount: number;
  imageUrl: string;
  discountBadge?: string;
  prepTime?: string;
  timeTag?: string;
}

const PREORDER_PLATTERS: PreOrderPlatterItem[] = (foodData.preorderPlatters as PreOrderPlatterItem[]) || [];

interface FoodPreOrderPlattersProps {
  platters?: PreOrderPlatterItem[];
  onPreOrderPress?: (item: PreOrderPlatterItem) => void;
  onViewAllPress?: () => void;
}

export const FoodPreOrderPlatters: React.FC<FoodPreOrderPlattersProps> = ({
  platters,
  onPreOrderPress,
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

  const displayPlatters = platters && platters.length > 0 ? platters : PREORDER_PLATTERS;

  useEffect(() => {
    const unregister = registerListener((scrollY, viewportHeight) => {
      if (visibleCount >= displayPlatters.length || isLoadingMore) return;
      const { y, height } = sectionLayoutRef.current;
      if (y === 0) return;

      if (scrollY + viewportHeight >= y + height - 200) {
        setIsLoadingMore(true);
        setTimeout(() => {
          setVisibleCount((prev) => Math.min(prev + 4, displayPlatters.length));
          setIsLoadingMore(false);
        }, 250);
      }
    });

    return unregister;
  }, [displayPlatters.length, visibleCount, isLoadingMore, registerListener]);

  if (displayPlatters.length === 0) {
    return null;
  }

  const displayedItems = displayPlatters.slice(0, visibleCount);

  return (
    <View
      onLayout={(e) => {
        sectionLayoutRef.current = {
          y: e.nativeEvent.layout.y,
          height: e.nativeEvent.layout.height,
        };
      }}
      className="my-5 w-full relative px-4"
    >
      {/* Container Box with Light Purple Accent */}
      <View
        style={{
          backgroundColor: isDarkMode ? '#1E1B4B' : '#F5F3FF',
          borderRadius: 24,
        }}
        className="w-full p-4 sm:p-5"
      >
        {/* Header Row */}
        <View className="flex-row items-center justify-between mb-4 w-full">
          <View className="flex-row items-center flex-1 min-w-0 pr-2">
            <Ionicons name="ribbon" size={24} color="#8B5CF6" style={{ marginRight: 8 }} />
            <Text
              numberOfLines={2}
              className={`text-base sm:text-xl font-black tracking-tight flex-1 ${
                isDarkMode ? 'text-purple-100' : 'text-slate-900'
              }`}
            >
              Special 24h Advance Pre-Order Platters
            </Text>
          </View>

          <View className="flex-row items-center shrink-0">
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={onViewAllPress}
              style={{ backgroundColor: '#8B5CF6' }}
              className="px-3.5 py-1.5 rounded-full flex-row items-center shadow-xs"
            >
              <Text style={{ color: '#FFFFFF' }} className="text-xs sm:text-sm font-black mr-1">
                View All
              </Text>
              <Ionicons name="arrow-forward" size={14} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>

        {/* 2-Column Vertical Grid of Cards */}
        <View className="flex-row flex-wrap justify-between gap-y-3.5">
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
                    category: 'Pre-Order Platters',
                    rating: item.rating,
                    reviewsCount: item.reviewsCount,
                    discountBadge: item.discountBadge,
                  })
                }
                style={{
                  width: '48.5%',
                  borderRadius: 18,
                  backgroundColor: isDarkMode ? '#0F172A' : '#FFFFFF',
                  borderWidth: 1,
                  borderColor: isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)',
                }}
                className="flex-col justify-between overflow-hidden relative shadow-md shrink-0"
              >
                {/* Full Width Top Image */}
                <View
                  style={{
                    width: '100%',
                    height: 140,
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
                      <View className="bg-[#8B5CF6] px-2 py-0.5 rounded-b-md shadow-xs">
                        <Text className="text-white text-[10px] font-black leading-tight text-center">
                          {item.discountBadge}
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
                      From 24h • {item.category}
                    </Text>
                  </View>

                  {/* Pricing & Purple Pre-Order Button with Fly Animation */}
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

                    <TouchableOpacity
                      activeOpacity={0.85}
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
                            onPreOrderPress?.(item);
                          },
                        });
                      }}
                      className="bg-[#8B5CF6] active:bg-purple-700 px-2.5 sm:px-3 py-1.5 rounded-xl flex-row items-center gap-1 shadow-xs"
                    >
                      <Ionicons name="cart-outline" size={13} color="#FFFFFF" />
                      <Text className="text-white text-[11px] sm:text-xs font-black">
                        Pre-Order
                      </Text>
                    </TouchableOpacity>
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
            <ActivityIndicator size="small" color="#8B5CF6" />
          </View>
        )}
      </View>
    </View>
  );
};
