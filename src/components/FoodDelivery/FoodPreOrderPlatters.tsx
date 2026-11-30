import React, { useMemo, useState } from 'react';
import {
  View,
  TouchableOpacity,
  Image,
  useWindowDimensions,
  ScrollView,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { cartStore } from '../../store/cartStore';
import { useWishlist } from '../../hooks/useWishlist';
import { rootNavigate } from '../../navigation/navigationRef';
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
  suggestedProducts?: any[];
  onPreOrderPress?: (item: PreOrderPlatterItem) => void;
  onViewAllPress?: () => void;
}

export const FoodPreOrderPlatters: React.FC<FoodPreOrderPlattersProps> = ({
  platters,
  suggestedProducts,
  onPreOrderPress,
  onViewAllPress,
}) => {
  const { isDarkMode } = useTheme();
  const { isBangla } = useLanguage();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { width: screenWidth } = useWindowDimensions();

  const [selectedPlatter, setSelectedPlatter] = useState<PreOrderPlatterItem | null>(null);
  const [selectedSuggestionIds, setSelectedSuggestionIds] = useState<string[]>([]);

  const displayPlatters = platters && platters.length > 0 ? platters : PREORDER_PLATTERS;

  const regularSuggestions = useMemo(() => {
    const fallbackSpecials = (foodData.specialDishes as any[]) || [];
    const source =
      suggestedProducts && suggestedProducts.length > 0 ? suggestedProducts : fallbackSpecials;
    return source
      .filter((p: any) => !p.isPreOrder && p.id !== selectedPlatter?.id)
      .slice(0, 6);
  }, [suggestedProducts, selectedPlatter?.id]);

  const openPreOrderPopup = (item: PreOrderPlatterItem) => {
    setSelectedPlatter(item);
    setSelectedSuggestionIds([]);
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

  const modalTotalPrice = useMemo(() => {
    if (!selectedPlatter) return 0;
    const suggestionsSum = regularSuggestions
      .filter((s: any) => selectedSuggestionIds.includes(String(s.id)))
      .reduce((acc: number, s: any) => acc + (Number(s.price) || 0), 0);
    return selectedPlatter.price + suggestionsSum;
  }, [selectedPlatter, regularSuggestions, selectedSuggestionIds]);

  if (displayPlatters.length === 0) {
    return null;
  }

  // Align left padding (16px) with other sections; show 1 full card + 1/3 of next card
  const horizontalPadding = 16;
  const cardGap = 12;
  const cardWidth = Math.max(220, Math.round(((screenWidth - horizontalPadding - cardGap) * 3) / 4));

  return (
    <View className="my-5 w-full relative">
      {/* Header Row */}
      <View className="flex-row items-center justify-between px-4 mb-3.5 w-full">
        <View className="flex-row items-center flex-1 min-w-0 pr-2">
          <Ionicons name="ribbon" size={24} color="#8B5CF6" style={{ marginRight: 8 }} />
          <Text
            numberOfLines={2}
            className={`text-lg sm:text-2xl font-black tracking-tight flex-1 ${
              isDarkMode ? 'text-slate-50' : 'text-slate-900'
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

      {/* Horizontal 1-Card Carousel with Side Peek */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToInterval={cardWidth + cardGap}
        snapToAlignment="start"
        contentContainerStyle={{
          paddingHorizontal: horizontalPadding,
          gap: cardGap,
        }}
      >
          {displayPlatters.map((item) => {
            const isFaved = isWishlisted(item.id);
            return (
              <TouchableOpacity
                key={item.id}
                activeOpacity={0.92}
                onPress={() => openPreOrderPopup(item)}
                style={{
                  width: cardWidth,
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
            );
          })}
        </ScrollView>

      {/* Pre-Order Regular Product Suggestion & Auto-Checkout Modal */}
      <Modal
        visible={!!selectedPlatter}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedPlatter(null)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.55)',
            justifyContent: 'flex-end',
          }}
        >
          <View
            style={{
              backgroundColor: isDarkMode ? '#0F172A' : '#FFFFFF',
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              maxHeight: '85%',
              paddingBottom: 20,
            }}
          >
            {/* Modal Header */}
            <View className="flex-row items-center justify-between px-5 pt-5 pb-3 border-b border-slate-100 dark:border-slate-800">
              <View className="flex-1 pr-3">
                <Text
                  className={`text-base font-black ${
                    isDarkMode ? 'text-slate-50' : 'text-slate-900'
                  }`}
                >
                  {isBangla ? 'প্রি-অর্ডার ও নিয়মিত আইটেম যোগ করুন' : 'Pre-Order & Add Regular Items'}
                </Text>
                <Text className="text-xs font-semibold text-purple-600 mt-0.5">
                  {isBangla
                    ? '১০০% ফুল অ্যাডভান্স পেমেন্ট প্রযোজ্য (COD প্রযোজ্য নয়)'
                    : '100% Full Advance Payment Required (No COD)'}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setSelectedPlatter(null)}
                className="w-8 h-8 rounded-full items-center justify-center bg-slate-100 dark:bg-slate-800"
              >
                <Ionicons name="close" size={18} color={isDarkMode ? '#E2E8F0' : '#334155'} />
              </TouchableOpacity>
            </View>

            <ScrollView className="px-5 pt-3" showsVerticalScrollIndicator={false}>
              {/* Selected Pre-Order Item Summary */}
              {selectedPlatter && (
                <View
                  style={{
                    backgroundColor: isDarkMode ? '#1E1B4B' : '#F5F3FF',
                    borderRadius: 16,
                    borderWidth: 1,
                    borderColor: isDarkMode ? '#4C1D95' : '#DDD6FE',
                  }}
                  className="flex-row items-center p-3 mb-4"
                >
                  <Image
                    source={{ uri: selectedPlatter.imageUrl }}
                    style={{ width: 60, height: 60, borderRadius: 12 }}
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
                      ৳{selectedPlatter.price}
                    </Text>
                  </View>
                </View>
              )}

              {/* Suggested Regular Products */}
              <Text
                className={`text-sm font-black mb-2.5 ${
                  isDarkMode ? 'text-slate-100' : 'text-slate-900'
                }`}
              >
                {isBangla
                  ? 'সাথে নিয়মিত খাবার যোগ করতে পারেন'
                  : 'Suggested Regular Items'}
              </Text>

              <View className="gap-2.5 pb-4">
                {regularSuggestions.map((prod: any) => {
                  const prodId = String(prod.id);
                  const isAdded = selectedSuggestionIds.includes(prodId);
                  const img = prod.imageUrl || prod.image || '';
                  return (
                    <View
                      key={prodId}
                      style={{
                        backgroundColor: isDarkMode ? '#1E293B' : '#F8FAFC',
                        borderRadius: 14,
                        borderWidth: 1,
                        borderColor: isAdded
                          ? '#8B5CF6'
                          : isDarkMode
                          ? '#334155'
                          : '#E2E8F0',
                      }}
                      className="flex-row items-center p-2.5"
                    >
                      <Image
                        source={{ uri: img }}
                        style={{ width: 50, height: 50, borderRadius: 10 }}
                        resizeMode="cover"
                      />
                      <View className="flex-1 ml-3 pr-2">
                        <Text
                          numberOfLines={1}
                          className={`text-xs sm:text-sm font-extrabold ${
                            isDarkMode ? 'text-slate-100' : 'text-slate-900'
                          }`}
                        >
                          {isBangla && prod.nameBn ? prod.nameBn : prod.name || prod.title}
                        </Text>
                        <Text className="text-[11px] text-slate-400 font-semibold">
                          {prod.category || 'Regular Item'}
                        </Text>
                        <Text className="text-xs font-black text-orange-600 mt-0.5">
                          ৳{prod.price}
                        </Text>
                      </View>
                      <TouchableOpacity
                        activeOpacity={0.85}
                        onPress={() => toggleSuggestion(prodId)}
                        style={{
                          backgroundColor: isAdded ? '#10B981' : '#8B5CF6',
                        }}
                        className="px-3 py-1.5 rounded-xl flex-row items-center gap-1"
                      >
                        <Ionicons
                          name={isAdded ? 'checkmark' : 'add'}
                          size={14}
                          color="#FFFFFF"
                        />
                        <Text className="text-white text-xs font-black">
                          {isAdded ? (isBangla ? 'যোগ করা হয়েছে' : 'Added') : isBangla ? 'যোগ' : 'Add'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  );
                })}
              </View>
            </ScrollView>

            {/* Footer Action: Add & Auto Navigate to Checkout */}
            <View className="px-5 pt-3 border-t border-slate-100 dark:border-slate-800">
              <TouchableOpacity
                activeOpacity={0.9}
                onPress={handleConfirmAndCheckout}
                style={{ backgroundColor: '#8B5CF6' }}
                className="w-full py-3.5 rounded-2xl flex-row items-center justify-center gap-2 shadow-md"
              >
                <Ionicons name="shield-checkmark" size={18} color="#FFFFFF" />
                <Text className="text-white text-sm font-black">
                  {`Checkout  ৳${modalTotalPrice}`}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};
