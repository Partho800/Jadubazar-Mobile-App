import React, { useMemo, useState, useRef, useEffect } from 'react';
import {
  View,
  TouchableOpacity,
  Image,
  useWindowDimensions,
  ScrollView,
  Modal,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { cartStore } from '../../store/cartStore';
import { useWishlist } from '../../hooks/useWishlist';
import { rootNavigate } from '../../navigation/navigationRef';
import { AppText as Text } from '../common/AppText';

import { foodData } from '../../data/productsData';
import { formatAmount } from '../../utils/formatPrice';
import { resolveImageUrl } from '../../api/config';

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
  platters?: any[];
  suggestedProducts?: any[];
  title?: string;
  titleBn?: string;
  onPreOrderPress?: (item: PreOrderPlatterItem) => void;
  onViewAllPress?: () => void;
}

export const FoodPreOrderPlatters: React.FC<FoodPreOrderPlattersProps> = ({
  platters,
  suggestedProducts,
  title,
  titleBn,
  onPreOrderPress,
  onViewAllPress,
}) => {
  const { isDarkMode } = useTheme();
  const { isBangla } = useLanguage();
  const insets = useSafeAreaInsets();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { width: screenWidth } = useWindowDimensions();

  const [selectedPlatter, setSelectedPlatter] = useState<PreOrderPlatterItem | null>(null);
  const [selectedSuggestionIds, setSelectedSuggestionIds] = useState<string[]>([]);
  const [activeSuggestionCat, setActiveSuggestionCat] = useState<string>('ALL');

  const displayPlatters = useMemo<PreOrderPlatterItem[]>(() => {
    const rawList = platters && platters.length > 0 ? platters : PREORDER_PLATTERS;
    return rawList.map((item: any, idx: number) => ({
      id: String(item.id || `platter-${idx}`),
      name: isBangla && item.titleBn ? item.titleBn : item.name || item.title || 'Pre-Order Platter',
      category: item.category || 'Pre-Order Platters',
      price: Number(item.price) || 0,
      originalPrice: item.originalPrice ?? item.prevPrice ? Number(item.originalPrice ?? item.prevPrice) : undefined,
      rating: Number(item.rating) || 4.8,
      reviewsCount: Number(item.reviewsCount) || 0,
      imageUrl: resolveImageUrl(item.imageUrl || item.image || '') || '',
      discountBadge: item.discountBadge,
      prepTime: item.prepTime || item.preparationTime,
      timeTag:
        item.timeTag ||
        (item.preOrderAdvanceHours ? `${item.preOrderAdvanceHours}h Advance` : undefined),
    }));
  }, [platters, isBangla]);

  const regularSuggestions = useMemo(() => {
    const fallbackSpecials = (foodData.specialDishes as any[]) || [];
    const source =
      suggestedProducts && suggestedProducts.length > 0 ? suggestedProducts : fallbackSpecials;
    return source
      .filter((p: any) => !p.isPreOrder && p.id !== selectedPlatter?.id)
      .slice(0, 20);
  }, [suggestedProducts, selectedPlatter?.id]);

  const openPreOrderPopup = (item: PreOrderPlatterItem) => {
    setSelectedPlatter(item);
    setSelectedSuggestionIds([]);
    setActiveSuggestionCat('ALL');
  };

  const toggleSuggestion = (id: string) => {
    setSelectedSuggestionIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleConfirmAndCheckout = () => {
    if (!selectedPlatter) return;

    cartStore.addItem({
      id: selectedPlatter.id,
      name: selectedPlatter.name,
      price: selectedPlatter.price,
      originalPrice: selectedPlatter.originalPrice,
      image: selectedPlatter.imageUrl,
      category: 'Pre-Order Platters',
      isPreOrder: true,
    });

    regularSuggestions
      .filter((s: any) => selectedSuggestionIds.includes(String(s.id)))
      .forEach((s: any) => {
        cartStore.addItem({
          id: String(s.id),
          name: s.name || s.title || 'Food Item',
          price: Number(s.price) || 0,
          originalPrice: s.originalPrice ? Number(s.originalPrice) : undefined,
          image: s.imageUrl || s.image || '',
          category: s.category || 'Food Delivery',
        });
      });

    onPreOrderPress?.(selectedPlatter);
    setSelectedPlatter(null);
    setSelectedSuggestionIds([]);

    try {
      rootNavigate('Checkout', { isPreOrder: true });
    } catch (e) {}
  };

  const suggestionCategories = useMemo(() => {
    const cats = new Set<string>();
    regularSuggestions.forEach((p: any) => {
      const catName = String(p?.category || p?.filterCategory || '').trim();
      if (catName) cats.add(catName);
    });
    return ['ALL', ...Array.from(cats)];
  }, [regularSuggestions]);

  const filteredSuggestions = useMemo(() => {
    if (activeSuggestionCat === 'ALL') return regularSuggestions;
    return regularSuggestions.filter((p: any) => {
      const catName = String(p?.category || p?.filterCategory || '').trim();
      return catName.toLowerCase() === activeSuggestionCat.toLowerCase();
    });
  }, [regularSuggestions, activeSuggestionCat]);

  const modalTotalPrice = useMemo(() => {
    if (!selectedPlatter) return 0;
    const suggestionsSum = regularSuggestions
      .filter((s: any) => selectedSuggestionIds.includes(String(s.id)))
      .reduce((acc: number, s: any) => acc + (Number(s.price) || 0), 0);
    return selectedPlatter.price + suggestionsSum;
  }, [selectedPlatter, regularSuggestions, selectedSuggestionIds]);

  const count = displayPlatters.length;
  const cardGap = 12;
  const cardWidth = Math.max(220, Math.round(screenWidth * 0.72));
  const snapInterval = cardWidth + cardGap;
  const sidePadding = Math.max(16, Math.round((screenWidth - cardWidth) / 2));

  const loopedPlatters = useMemo(() => {
    if (count <= 1) return displayPlatters;
    return [...displayPlatters, ...displayPlatters, ...displayPlatters];
  }, [displayPlatters, count]);

  const scrollRef = useRef<any>(null);
  const scrollX = useRef(new Animated.Value(count > 1 ? count * snapInterval : 0)).current;
  const activeIdxRef = useRef(count > 1 ? count : 0);
  const isTouchingRef = useRef(false);

  // Position at middle copy on mount/count change so both left & right cards peek immediately
  useEffect(() => {
    if (count > 1) {
      activeIdxRef.current = count;
      const timer = setTimeout(() => {
        scrollRef.current?.scrollTo({ x: count * snapInterval, animated: false });
      }, 40);
      return () => clearTimeout(timer);
    }
  }, [count, snapInterval]);

  // Auto-play every 3.5 seconds when not touching or modal open
  useEffect(() => {
    if (count <= 1) return;
    const interval = setInterval(() => {
      if (isTouchingRef.current || selectedPlatter) return;
      const nextIdx = activeIdxRef.current + 1;
      activeIdxRef.current = nextIdx;
      scrollRef.current?.scrollTo({ x: nextIdx * snapInterval, animated: true });

      if (nextIdx >= count * 2) {
        setTimeout(() => {
          if (!isTouchingRef.current) {
            const resetIdx = nextIdx - count;
            activeIdxRef.current = resetIdx;
            scrollRef.current?.scrollTo({ x: resetIdx * snapInterval, animated: false });
          }
        }, 420);
      }
    }, 3500);
    return () => clearInterval(interval);
  }, [count, snapInterval, selectedPlatter]);

  const handleMomentumEnd = (e: any) => {
    isTouchingRef.current = false;
    if (count <= 1) return;
    const offsetX = e.nativeEvent.contentOffset.x;
    const idx = Math.round(offsetX / snapInterval);
    activeIdxRef.current = idx;

    if (idx < count) {
      const wrapped = idx + count;
      activeIdxRef.current = wrapped;
      scrollRef.current?.scrollTo({ x: wrapped * snapInterval, animated: false });
    } else if (idx >= count * 2) {
      const wrapped = idx - count;
      activeIdxRef.current = wrapped;
      scrollRef.current?.scrollTo({ x: wrapped * snapInterval, animated: false });
    }
  };

  if (count === 0) {
    return null;
  }

  return (
    <View className="my-5 w-full relative">
      {/* Header Row */}
      <View className="flex-row items-center justify-between px-4 mb-3.5 w-full">
        <View className="flex-row items-center flex-1 min-w-0 pr-2">
          <Ionicons name="ribbon" size={24} color="#8B5CF6" style={{ marginRight: 8 }} />
          <Text
            numberOfLines={1}
            className={`text-lg sm:text-xl font-black tracking-tight flex-1 ${
              isDarkMode ? 'text-slate-50' : 'text-slate-900'
            }`}
          >
            {isBangla ? titleBn || 'প্রি-অর্ডার প্ল্যাটার' : title || 'Pre-Order Platters'}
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

      {/* Center-Focused Auto-Play Carousel with Left & Right Side Peek */}
      <Animated.ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToInterval={snapInterval}
        snapToAlignment="start"
        scrollEventThrottle={16}
        onScrollBeginDrag={() => {
          isTouchingRef.current = true;
        }}
        onMomentumScrollEnd={handleMomentumEnd}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { x: scrollX } } }],
          { useNativeDriver: true }
        )}
        contentContainerStyle={{
          paddingHorizontal: sidePadding,
          gap: cardGap,
        }}
      >
          {loopedPlatters.map((item, idx) => {
            const isFaved = isWishlisted(item.id);
            const centerOffset = idx * snapInterval;
            const opacity =
              count > 1
                ? scrollX.interpolate({
                    inputRange: [
                      centerOffset - snapInterval,
                      centerOffset,
                      centerOffset + snapInterval,
                    ],
                    outputRange: [0.68, 1, 0.68],
                    extrapolate: 'clamp',
                  })
                : 1;
            const scale =
              count > 1
                ? scrollX.interpolate({
                    inputRange: [
                      centerOffset - snapInterval,
                      centerOffset,
                      centerOffset + snapInterval,
                    ],
                    outputRange: [0.93, 1, 0.93],
                    extrapolate: 'clamp',
                  })
                : 1;

            return (
              <Animated.View
                key={`${item.id}-${idx}`}
                style={{
                  width: cardWidth,
                  opacity,
                  transform: [{ scale }],
                }}
              >
              <TouchableOpacity
                activeOpacity={0.92}
                onPress={() => openPreOrderPopup(item)}
                style={{
                  width: '100%',
                  borderRadius: 18,
                  backgroundColor: isDarkMode ? '#0F172A' : '#FFFFFF',
                  borderWidth: 1,
                  borderColor: isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)',
                  overflow: 'hidden',
                }}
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
                <View className="p-3 flex-col">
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
                          ৳{formatAmount(item.originalPrice)}
                        </Text>
                      )}
                      <Text
                        className={`text-sm sm:text-base font-black ${
                          isDarkMode ? 'text-slate-50' : 'text-slate-900'
                        }`}
                      >
                        ৳{formatAmount(item.price)}
                      </Text>
                    </View>

                    <TouchableOpacity
                      activeOpacity={0.85}
                      onPress={(e) => {
                        e?.stopPropagation?.();
                        openPreOrderPopup(item);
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
              </Animated.View>
            );
          })}
        </Animated.ScrollView>

      {/* Full-Page Pre-Order Regular Product Suggestion & Auto-Checkout Modal */}
      <Modal
        visible={!!selectedPlatter}
        transparent={false}
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setSelectedPlatter(null)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: isDarkMode ? '#0F172A' : '#F8FAFC',
            paddingTop: insets.top,
          }}
        >
          {/* Full-Page Header */}
          <View
            style={{
              backgroundColor: isDarkMode ? '#0F172A' : '#FFFFFF',
            }}
            className="flex-row items-center justify-between px-4 py-3 border-b border-slate-200/70 dark:border-slate-800"
          >
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => setSelectedPlatter(null)}
              className="w-9 h-9 rounded-full items-center justify-center bg-slate-100 dark:bg-slate-800 mr-3"
            >
              <Ionicons name="arrow-back" size={19} color={isDarkMode ? '#E2E8F0' : '#0F172A'} />
            </TouchableOpacity>

            <View className="flex-1 pr-2">
              <Text
                numberOfLines={1}
                className={`text-base font-black ${
                  isDarkMode ? 'text-slate-50' : 'text-slate-900'
                }`}
              >
                {isBangla ? 'প্রি-অর্ডার ও নিয়মিত আইটেম' : 'Pre-Order & Regular Items'}
              </Text>
              <Text numberOfLines={1} className="text-[11px] font-semibold text-purple-600">
                {isBangla
                  ? '১০০% ফুল অ্যাডভান্স পেমেন্ট প্রযোজ্য (COD প্রযোজ্য নয়)'
                  : '100% Full Advance Payment Required (No COD)'}
              </Text>
            </View>

            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => setSelectedPlatter(null)}
              className="w-9 h-9 rounded-full items-center justify-center bg-slate-100 dark:bg-slate-800"
            >
              <Ionicons name="close" size={19} color={isDarkMode ? '#E2E8F0' : '#334155'} />
            </TouchableOpacity>
          </View>

          <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
            {/* Selected Pre-Order Item Summary */}
            {selectedPlatter && (
              <View
                style={{
                  backgroundColor: isDarkMode ? '#1E1B4B' : '#F5F3FF',
                  borderRadius: 16,
                  borderWidth: 1,
                  borderColor: isDarkMode ? '#4C1D95' : '#DDD6FE',
                }}
                className="mx-4 mt-4 flex-row items-center p-3 mb-4"
              >
                <Image
                  source={{ uri: selectedPlatter.imageUrl }}
                  style={{ width: 64, height: 64, borderRadius: 12 }}
                  resizeMode="cover"
                />
                <View className="flex-1 ml-3">
                  <View className="flex-row items-center gap-1.5 mb-0.5">
                    <View className="bg-[#8B5CF6] px-2 py-0.5 rounded-full">
                      <Text className="text-white text-[10px] font-black">PRE-ORDER</Text>
                    </View>
                    <Text className="text-[11px] font-semibold text-slate-500">24h Advance</Text>
                  </View>
                  <Text
                    numberOfLines={2}
                    className={`text-sm font-black ${
                      isDarkMode ? 'text-slate-50' : 'text-slate-900'
                    }`}
                  >
                    {isBangla && (selectedPlatter as any).nameBn
                      ? (selectedPlatter as any).nameBn
                      : selectedPlatter.name}
                  </Text>
                  <Text className="text-sm font-black text-[#8B5CF6] mt-0.5">
                    ৳{formatAmount(selectedPlatter.price)}
                  </Text>
                </View>
              </View>
            )}

            {/* Suggested Regular Products Header (Popular Dishes Style) */}
            <View className="flex-row items-center px-4 mb-3">
              <Ionicons name="flame" size={20} color="#FF6B00" style={{ marginRight: 6 }} />
              <Text
                className={`text-base font-black tracking-tight ${
                  isDarkMode ? 'text-slate-50' : 'text-slate-900'
                }`}
              >
                {isBangla
                  ? 'সাথে নিয়মিত খাবার যোগ করুন'
                  : 'Add Regular Dishes'}
              </Text>
            </View>

            {/* Category Filter Pills (Popular Dishes Style) */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              className="px-4 mb-4"
              contentContainerStyle={{ paddingRight: 16 }}
            >
              {suggestionCategories.map((cat) => {
                const isActive = activeSuggestionCat === cat;
                const label =
                  cat === 'ALL' ? (isBangla ? 'সব খাবার' : 'All Dishes') : cat;
                return (
                  <TouchableOpacity
                    key={cat}
                    activeOpacity={0.8}
                    onPress={() => setActiveSuggestionCat(cat)}
                    style={{
                      backgroundColor: isActive
                        ? '#FF6B00'
                        : isDarkMode
                        ? '#1E293B'
                        : '#FFFFFF',
                      borderColor: isActive
                        ? '#FF6B00'
                        : isDarkMode
                        ? '#334155'
                        : '#E2E8F0',
                      marginRight: 8,
                    }}
                    className="px-3.5 py-2 rounded-full border flex-row items-center gap-1.5"
                  >
                    <Ionicons
                      name={cat === 'ALL' ? 'restaurant-outline' : 'fast-food-outline'}
                      size={14}
                      color={isActive ? '#FFFFFF' : '#FF6B00'}
                    />
                    <Text
                      className={`text-xs font-black ${
                        isActive
                          ? 'text-white'
                          : isDarkMode
                          ? 'text-slate-200'
                          : 'text-slate-800'
                      }`}
                    >
                      {label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* 2-Column Ecommerce-Style Product Cards Grid */}
            <View className="mx-4 flex-row flex-wrap justify-between gap-y-3 pb-6">
              {filteredSuggestions.map((prod: any) => {
                const prodId = String(prod.id);
                const isAdded = selectedSuggestionIds.includes(prodId);
                const img = prod.imageUrl || prod.image || '';
                const title =
                  isBangla && prod.nameBn ? prod.nameBn : prod.name || prod.title || 'Dish';
                const hasOld = Boolean(prod.originalPrice && prod.originalPrice > prod.price);

                return (
                  <TouchableOpacity
                    key={prodId}
                    activeOpacity={0.9}
                    onPress={() => toggleSuggestion(prodId)}
                    style={{
                      width: '48.5%',
                      borderRadius: 12,
                      backgroundColor: isDarkMode ? '#1E293B' : '#FFFFFF',
                      borderWidth: isAdded ? 1.5 : 1,
                      borderColor: isAdded
                        ? '#10B981'
                        : isDarkMode
                        ? '#334155'
                        : '#E5E7EB',
                      overflow: 'hidden',
                    }}
                  >
                    <View
                      style={{
                        width: '100%',
                        height: 118,
                        backgroundColor: isDarkMode ? '#0F172A' : '#F8FAFC',
                        position: 'relative',
                      }}
                    >
                      {Boolean(img) ? (
                        <Image
                          source={{ uri: img }}
                          style={{ width: '100%', height: '100%' }}
                          resizeMode="cover"
                        />
                      ) : (
                        <View className="w-full h-full items-center justify-center">
                          <Ionicons name="fast-food-outline" size={26} color="#9CA3AF" />
                        </View>
                      )}

                      {Boolean(prod.discountBadge) && (
                        <View
                          style={{
                            position: 'absolute',
                            top: 0,
                            left: 8,
                            backgroundColor: '#FF6B00',
                            paddingHorizontal: 6,
                            paddingVertical: 2.5,
                            borderBottomLeftRadius: 6,
                            borderBottomRightRadius: 6,
                          }}
                        >
                          <Text className="text-white text-[9px] font-black uppercase">
                            {prod.discountBadge}
                          </Text>
                        </View>
                      )}

                      {/* Bottom-Right Add/Selected Button */}
                      <View
                        style={{
                          position: 'absolute',
                          bottom: 7,
                          right: 7,
                          width: 30,
                          height: 30,
                          borderRadius: 15,
                          backgroundColor: isAdded ? '#10B981' : '#FFFFFF',
                          borderWidth: 1,
                          borderColor: isAdded ? '#10B981' : '#E5E7EB',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Ionicons
                          name={isAdded ? 'checkmark' : 'add'}
                          size={18}
                          color={isAdded ? '#FFFFFF' : '#FF6B00'}
                        />
                      </View>
                    </View>

                    <View style={{ paddingHorizontal: 10, paddingVertical: 8 }}>
                      <Text
                        numberOfLines={2}
                        style={{
                          fontSize: 11.5,
                          fontWeight: '700',
                          lineHeight: 15,
                          minHeight: 30,
                          color: isDarkMode ? '#F8FAFC' : '#111827',
                        }}
                      >
                        {title}
                      </Text>

                      <View className="flex-row items-center justify-between mt-1">
                        <View className="flex-row items-center gap-1.5">
                          <Text style={{ fontSize: 13.5, fontWeight: '900', color: '#FF6B00' }}>
                            ৳{formatAmount(prod.price)}
                          </Text>
                          {hasOld ? (
                            <Text
                              style={{
                                fontSize: 10.5,
                                color: isDarkMode ? '#64748B' : '#9CA3AF',
                                textDecorationLine: 'line-through',
                              }}
                            >
                              ৳{formatAmount(prod.originalPrice)}
                            </Text>
                          ) : null}
                        </View>

                        {prod.rating ? (
                          <View className="flex-row items-center gap-0.5">
                            <Ionicons name="star" size={11} color="#F59E0B" />
                            <Text
                              style={{
                                fontSize: 10.5,
                                fontWeight: '700',
                                color: isDarkMode ? '#CBD5E1' : '#475569',
                              }}
                            >
                              {prod.rating}
                            </Text>
                          </View>
                        ) : null}
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>

          {/* Footer Action: Add & Auto Navigate to Checkout */}
          <View
            style={{
              backgroundColor: isDarkMode ? '#0F172A' : '#FFFFFF',
              paddingBottom: Math.max(insets.bottom, 14),
            }}
            className="px-4 pt-3 border-t border-slate-200/70 dark:border-slate-800"
          >
            <TouchableOpacity
              activeOpacity={0.9}
              onPress={handleConfirmAndCheckout}
              style={{ backgroundColor: '#8B5CF6' }}
              className="w-full py-3.5 rounded-2xl flex-row items-center justify-center gap-2 shadow-md"
            >
              <Ionicons name="shield-checkmark" size={18} color="#FFFFFF" />
              <Text className="text-white text-sm font-black">
                {`Checkout  ৳${formatAmount(modalTotalPrice)}`}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};
