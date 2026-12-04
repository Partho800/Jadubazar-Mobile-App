import React from 'react';
import { View, TouchableOpacity, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { AppText as Text } from '../common/AppText';
import { resolveImageUrl } from '../../api/config';
import { servicesData } from '../../data/productsData';
import { formatAmount } from '../../utils/formatPrice';

export interface BookingServiceItem {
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

const FALLBACK_POPULAR_SERVICES: BookingServiceItem[] = ((servicesData as any).popularServices || []) as BookingServiceItem[];

interface ServicesPopularBookingProps {
  items?: any[];
  onServiceBookPress?: (service: any) => void;
  onDirectCheckoutPress?: (service: any) => void;
}

export const ServicesPopularBooking: React.FC<ServicesPopularBookingProps> = ({
  items,
  onServiceBookPress,
  onDirectCheckoutPress,
}) => {
  const { isDarkMode } = useTheme();
  const { isBangla, t } = useLanguage();

  const displayList = (Array.isArray(items) && items.length > 0)
    ? items
    : FALLBACK_POPULAR_SERVICES;

  return (
    <View className="my-8 w-full max-w-[1100px] self-center px-4">
      {/* 1. Section Header */}
      <View className="mb-6">
        <Text
          className={`text-xl sm:text-2xl font-black tracking-tight ${
            isDarkMode ? 'text-slate-50' : 'text-[#0F172A]'
          }`}
        >
          {t('popularBookingTitle') !== 'popularBookingTitle'
            ? t('popularBookingTitle')
            : 'Popular Booking Services'}
        </Text>
      </View>

      {/* 2. 2 Cards Per Line Grid (2x2 Layout) */}
      <View className="flex-row flex-wrap justify-between gap-y-5">
        {displayList.map((item: any) => {
          const title = isBangla
            ? (item.titleBn || item.title || (item.titleKey && t(item.titleKey) !== item.titleKey ? t(item.titleKey) : item.defaultTitle))
            : (item.title || item.titleBn || (item.titleKey && t(item.titleKey) !== item.titleKey ? t(item.titleKey) : item.defaultTitle));

          const desc = isBangla
            ? (item.descriptionBn || item.description || (item.subKey && t(item.subKey) !== item.subKey ? t(item.subKey) : item.defaultSub))
            : (item.description || item.descriptionBn || (item.subKey && t(item.subKey) !== item.subKey ? t(item.subKey) : item.defaultSub));

          const categoryName = item.category || item.categoryTag || 'Service Deals';
          const imageUri = resolveImageUrl(item.image || item.imageUrl);
          const rating = item.rating || 4.9;
          const duration = item.duration || '1-2 Hours';
          const price = item.price || 0;

          return (
            <TouchableOpacity
              key={item.id}
              activeOpacity={0.9}
              onPress={() => onServiceBookPress?.(item)}
              className={`w-[48%] md:w-[48.5%] rounded-3xl overflow-hidden border shadow-md ${
                isDarkMode
                  ? 'bg-slate-900 border-slate-800 shadow-none'
                  : 'bg-white border-slate-100 shadow-slate-200/40'
              }`}
            >
              {/* Top Image Container */}
              <View className="w-full h-[180px] sm:h-[220px] bg-slate-100 dark:bg-slate-950 relative overflow-hidden">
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
                        onServiceBookPress?.(item);
                      }
                    }}
                    className="w-8 h-8 rounded-full bg-[#5B50E6] items-center justify-center shadow-xs"
                  >
                    <Ionicons name="cart-outline" size={16} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};
