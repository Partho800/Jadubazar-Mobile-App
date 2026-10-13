import React, { useRef } from 'react';
import {
  View,
  TouchableOpacity,
  Image,
  ScrollView,
  useWindowDimensions,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { AppText as Text } from '../common/AppText';
import { resolveImageUrl } from '../../api/config';
import { servicesData } from '../../data/productsData';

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
}

export const ServicesDeepCleaningPest: React.FC<ServicesDeepCleaningPestProps> = ({
  items,
  onServicePress,
}) => {
  const { isDarkMode } = useTheme();
  const { isBangla, t } = useLanguage();
  const { width } = useWindowDimensions();
  const scrollRef = useRef<ScrollView>(null);
  const scrollX = useRef<number>(0);

  const displayList = (Array.isArray(items) && items.length > 0)
    ? items
    : FALLBACK_CLEANING_PEST_SERVICES;

  const cardWidth = width >= 640 ? 276 : 246;

  const handleScrollPrev = () => {
    const targetX = Math.max(0, scrollX.current - cardWidth);
    scrollX.current = targetX;
    scrollRef.current?.scrollTo({ x: targetX, animated: true });
  };

  const handleScrollNext = () => {
    const maxScroll = Math.max(0, (displayList.length - 1) * cardWidth);
    const targetX = Math.min(maxScroll, scrollX.current + cardWidth);
    scrollX.current = targetX;
    scrollRef.current?.scrollTo({ x: targetX, animated: true });
  };

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    scrollX.current = event.nativeEvent.contentOffset.x;
  };

  return (
    <View className="my-8 w-full max-w-[1100px] self-center">
      {/* 1. Header Area with Prev (<) & Next (>) Arrows */}
      <View className="flex-row items-center justify-between px-4 mb-5">
        <Text
          className={`flex-1 mr-3 text-lg sm:text-xl font-bold tracking-tight ${
            isDarkMode ? 'text-slate-50' : 'text-[#0F172A]'
          }`}
        >
          {t('deepCleaningPestTitle') !== 'deepCleaningPestTitle'
            ? t('deepCleaningPestTitle')
            : 'Home Deep Cleaning & Pest Eradication'}
        </Text>

        {/* Scroll Navigation Arrows */}
        <View className="flex-row items-center gap-2">
          {/* Scroll Prev */}
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={handleScrollPrev}
            className={`w-9 h-9 rounded-full border items-center justify-center shadow-xs ${
              isDarkMode
                ? 'bg-slate-900 border-slate-800'
                : 'bg-white border-slate-200'
            }`}
          >
            <Ionicons
              name="chevron-back"
              size={18}
              color={isDarkMode ? '#CBD5E1' : '#475569'}
            />
          </TouchableOpacity>

          {/* Scroll Next */}
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={handleScrollNext}
            className={`w-9 h-9 rounded-full border items-center justify-center shadow-xs ${
              isDarkMode
                ? 'bg-slate-900 border-slate-800'
                : 'bg-white border-slate-200'
            }`}
          >
            <Ionicons
              name="chevron-forward"
              size={18}
              color={isDarkMode ? '#CBD5E1' : '#475569'}
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* 2. Carousel ScrollView */}
      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        contentContainerClassName="px-4 gap-4"
      >
        {displayList.map((item: any) => {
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
              className={`w-[230px] sm:w-[260px] rounded-3xl overflow-hidden border shadow-md ${
                isDarkMode
                  ? 'bg-slate-900 border-slate-800 shadow-none'
                  : 'bg-white border-slate-100 shadow-slate-200/40'
              }`}
            >
              {/* Top Image Container */}
              <View className="w-full h-[180px] sm:h-[200px] bg-slate-100 dark:bg-slate-950 relative overflow-hidden">
                <Image
                  source={{ uri: imageUri }}
                  className="w-full h-full"
                  resizeMode="cover"
                />

                {/* Top-Left Category Pill Tag */}
                <View className="absolute top-3 left-3 bg-black/60 backdrop-blur-md px-3 py-1 rounded-full border border-white/20">
                  <Text className="text-white font-black text-[10px] uppercase tracking-wider">
                    {categoryName}
                  </Text>
                </View>
              </View>

              {/* Content Details Area */}
              <View className="p-4 sm:p-5">
                {/* Title */}
                <Text
                  numberOfLines={2}
                  className={`text-sm sm:text-base font-extrabold leading-snug mb-2 min-h-[40px] ${
                    isDarkMode ? 'text-slate-100' : 'text-[#0F172A]'
                  }`}
                >
                  {title}
                </Text>

                {/* Subtitle / Description */}
                <Text
                  numberOfLines={2}
                  className={`text-xs font-medium leading-relaxed mb-3 min-h-[32px] ${
                    isDarkMode ? 'text-slate-400' : 'text-slate-500'
                  }`}
                >
                  {desc}
                </Text>

                {/* Rating & Duration Row */}
                <View className="flex-row items-center gap-1.5 mb-4">
                  <Ionicons name="star" size={14} color="#EAB308" />
                  <Text
                    className={`text-xs font-black ${
                      isDarkMode ? 'text-slate-100' : 'text-slate-900'
                    }`}
                  >
                    {rating}
                  </Text>
                  <Text className="text-xs font-black text-slate-400">•</Text>
                  <Text
                    className={`text-xs font-extrabold ${
                      isDarkMode ? 'text-slate-300' : 'text-slate-600'
                    }`}
                  >
                    {duration}
                  </Text>
                </View>

                {/* Divider Line & Price Row */}
                <View className="pt-3 border-t border-slate-100 dark:border-slate-800 flex-row items-center justify-between">
                  <View>
                    <Text className="text-[10px] font-black tracking-wider uppercase text-slate-400">
                      {t('startingAt') !== 'startingAt'
                        ? t('startingAt')
                        : 'STARTING AT'}
                    </Text>
                    <Text
                      className={`text-lg sm:text-xl font-black ${
                        isDarkMode ? 'text-slate-50' : 'text-[#0F172A]'
                      }`}
                    >
                      ৳{price}
                    </Text>
                  </View>

                  {/* Right Arrow Icon */}
                  <Ionicons name="arrow-forward" size={18} color="#5B50E6" />
                </View>
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
};
