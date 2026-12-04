import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  TouchableOpacity,
  Image,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { useScrollNotifier } from '../../context/ScrollContext';
import { AppText as Text } from '../common/AppText';
import { resolveImageUrl } from '../../api/config';
import { servicesData } from '../../data/productsData';
import { formatAmount } from '../../utils/formatPrice';

export interface CleaningPestServiceItem {
  id: string;
  categoryTag?: string;
  category?: string;
  titleKey?: string;
  defaultTitle?: string;
  title?: string;
  titleBn?: string;
  subKey?: string;
  defaultSub?: string;
  description?: string;
  descriptionBn?: string;
  rating?: number;
  duration?: string;
  price?: number;
  imageUrl?: string;
  image?: string;
  [key: string]: any;
}

const FALLBACK_CLEANING_PEST_SERVICES: CleaningPestServiceItem[] = ((servicesData as any).deepCleaningPest || []) as CleaningPestServiceItem[];

interface ServicesDeepCleaningPestProps {
  items?: any[];
  onServicePress?: (service: any) => void;
  onDirectCheckoutPress?: (service: any) => void;
}

export const ServicesDeepCleaningPest: React.FC<ServicesDeepCleaningPestProps> = ({
  items,
  onServicePress,
  onDirectCheckoutPress,
}) => {
  const { isDarkMode } = useTheme();
  const { isBangla, t } = useLanguage();

  const [visibleCount, setVisibleCount] = useState<number>(4);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);
  const sectionLayoutRef = useRef<{ y: number; height: number }>({ y: 0, height: 0 });
  const { registerListener } = useScrollNotifier();

  const displayList = (Array.isArray(items) && items.length > 0)
    ? items
    : FALLBACK_CLEANING_PEST_SERVICES;

  useEffect(() => {
    const unregister = registerListener((scrollY, viewportHeight) => {
      if (visibleCount >= displayList.length || isLoadingMore) return;
      const { y, height } = sectionLayoutRef.current;
      if (y === 0) return;

      if (scrollY + viewportHeight >= y + height - 200) {
        setIsLoadingMore(true);
        setTimeout(() => {
          setVisibleCount((prev) => Math.min(prev + 4, displayList.length));
          setIsLoadingMore(false);
        }, 250);
      }
    });

    return unregister;
  }, [displayList.length, visibleCount, isLoadingMore, registerListener]);

  const displayedItems = displayList.slice(0, visibleCount);

  return (
    <View
      onLayout={(e) => {
        sectionLayoutRef.current = {
          y: e.nativeEvent.layout.y,
          height: e.nativeEvent.layout.height,
        };
      }}
      className="my-8 w-full max-w-[1100px] self-center"
    >
      {/* 1. Header Area */}
      <View className="px-4 mb-5">
        <Text
          className={`text-lg sm:text-xl font-bold tracking-tight ${
            isDarkMode ? 'text-slate-50' : 'text-[#0F172A]'
          }`}
        >
          {t('deepCleaningPestTitle') !== 'deepCleaningPestTitle'
            ? t('deepCleaningPestTitle')
            : 'Home Deep Cleaning & Pest Eradication'}
        </Text>
      </View>

      {/* 2. 2 Cards Per Row Vertical Grid */}
      <View className="px-4 flex-row flex-wrap justify-between gap-y-4">
        {displayedItems.map((item: any) => {
          const title = isBangla
            ? (item.titleBn || item.title || (item.titleKey && t(item.titleKey) !== item.titleKey ? t(item.titleKey) : item.defaultTitle))
            : (item.title || item.titleBn || (item.titleKey && t(item.titleKey) !== item.titleKey ? t(item.titleKey) : item.defaultTitle));

          const desc = isBangla
            ? (item.descriptionBn || item.description || (item.subKey && t(item.subKey) !== item.subKey ? t(item.subKey) : item.defaultSub))
            : (item.description || item.descriptionBn || (item.subKey && t(item.subKey) !== item.subKey ? t(item.subKey) : item.defaultSub));

          const categoryName = item.category || item.categoryTag || 'Deep Cleaning';
          const imageUri = resolveImageUrl(item.image || item.imageUrl);
          const rating = item.rating || 4.9;
          const duration = item.duration || '2-3 Hours';
          const price = item.price || 0;

          return (
            <TouchableOpacity
              key={item.id}
              activeOpacity={0.92}
              onPress={() => onServicePress?.(item)}
              style={{ width: '48.5%' }}
              className={`rounded-3xl overflow-hidden border shadow-md ${
                isDarkMode
                  ? 'bg-slate-900 border-slate-800 shadow-none'
                  : 'bg-white border-slate-100 shadow-slate-200/40'
              }`}
            >
              {/* Top Image Container */}
              <View className="w-full h-[150px] sm:h-[190px] bg-slate-100 dark:bg-slate-950 relative overflow-hidden">
                <Image
                  source={{ uri: imageUri }}
                  className="w-full h-full"
                  resizeMode="cover"
                />

                {/* Top-Left Category Pill Tag */}
                <View className="absolute top-2.5 left-2.5 bg-black/60 backdrop-blur-md px-2.5 py-1 rounded-full border border-white/20">
                  <Text className="text-white font-black text-[9px] sm:text-[10px] uppercase tracking-wider">
                    {categoryName}
                  </Text>
                </View>
              </View>

              {/* Content Details Area */}
              <View className="p-3.5 sm:p-4">
                {/* Title */}
                <Text
                  numberOfLines={2}
                  className={`text-xs sm:text-sm font-extrabold leading-snug mb-1.5 min-h-[36px] ${
                    isDarkMode ? 'text-slate-100' : 'text-[#0F172A]'
                  }`}
                >
                  {title}
                </Text>

                {/* Subtitle / Description */}
                <Text
                  numberOfLines={2}
                  className={`text-[11px] sm:text-xs font-medium leading-relaxed mb-2.5 min-h-[30px] ${
                    isDarkMode ? 'text-slate-400' : 'text-slate-500'
                  }`}
                >
                  {desc}
                </Text>

                {/* Rating & Duration Row */}
                <View className="flex-row items-center gap-1.5 mb-3">
                  <Ionicons name="star" size={13} color="#EAB308" />
                  <Text
                    className={`text-xs font-black ${
                      isDarkMode ? 'text-slate-100' : 'text-slate-900'
                    }`}
                  >
                    {rating}
                  </Text>
                  <Text className="text-xs font-black text-slate-400">•</Text>
                  <Text
                    className={`text-[11px] font-extrabold ${
                      isDarkMode ? 'text-slate-300' : 'text-slate-600'
                    }`}
                  >
                    {duration}
                  </Text>
                </View>

                {/* Divider Line & Price Row */}
                <View className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex-row items-center justify-between">
                  <View>
                    <Text className="text-[9px] font-black tracking-wider uppercase text-slate-400">
                      {t('startingAt') !== 'startingAt'
                        ? t('startingAt')
                        : 'STARTING AT'}
                    </Text>
                    <Text
                      className={`text-base sm:text-lg font-black ${
                        isDarkMode ? 'text-slate-50' : 'text-[#0F172A]'
                      }`}
                    >
                      ৳{formatAmount(price)}
                    </Text>
                  </View>

                  {/* Direct Checkout Cart Button */}
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={(e) => {
                      e?.stopPropagation?.();
                      if (onDirectCheckoutPress) {
                        onDirectCheckoutPress(item);
                      } else {
                        onServicePress?.(item);
                      }
                    }}
                    className="w-8 h-8 rounded-full bg-[#5B50E6] items-center justify-center shadow-xs"
                  >
                    <Ionicons name="cart-outline" size={15} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Auto-Load Spinner or View More Trigger */}
      {visibleCount < displayList.length && (
        <View className="mt-4 px-4 items-center justify-center">
          {isLoadingMore ? (
            <View className="py-2 flex-row items-center gap-2">
              <ActivityIndicator size="small" color="#5B50E6" />
              <Text className="text-xs font-semibold text-slate-400">
                {isBangla ? 'আরও সেবা লোড হচ্ছে...' : 'Loading more services...'}
              </Text>
            </View>
          ) : (
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => {
                setIsLoadingMore(true);
                setTimeout(() => {
                  setVisibleCount((prev) => Math.min(prev + 4, displayList.length));
                  setIsLoadingMore(false);
                }, 250);
              }}
              className={`py-2 px-5 rounded-full border shadow-xs flex-row items-center gap-1.5 ${
                isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
              }`}
            >
              <Text className={`text-xs font-bold ${isDarkMode ? 'text-slate-200' : 'text-slate-800'}`}>
                {isBangla ? 'আরও দেখুন' : 'View More'}
              </Text>
              <Ionicons name="chevron-down" size={14} color={isDarkMode ? '#CBD5E1' : '#475569'} />
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
};
