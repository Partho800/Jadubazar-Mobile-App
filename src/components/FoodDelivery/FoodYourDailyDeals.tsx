import React from 'react';
import { View, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { AppText as Text } from '../common/AppText';
import { resolveImageUrl } from '../../api/config';
import { FoodEcommerceCard, FoodCardItem } from './FoodEcommerceCard';

export interface DailyDealCard {
  id: string;
  gradientColors?: readonly [string, string, ...string[]];
  title: string;
  titleBn?: string;
  dealTitle?: string;
  dealTitleBn?: string;
  subtitle: string;
  subtitleBn?: string;
  description?: string;
  descriptionBn?: string;
  code: string;
  tag?: string;
  tagBn?: string;
  brandBadges?: string[];
  imageUrl: string;
  price?: number;
  prevPrice?: number;
  tncText?: string;
  tncTextBn?: string;
  imageBgColor?: string;
  [key: string]: any;
}

interface FoodYourDailyDealsProps {
  dailyDeals?: any;
  dealsBanner?: any;
  onDealPress?: (deal: DailyDealCard) => void;
}

export const FoodYourDailyDeals: React.FC<FoodYourDailyDealsProps> = ({
  dailyDeals,
  dealsBanner,
}) => {
  const { isDarkMode } = useTheme();
  const { isBangla } = useLanguage();

  const cardItems: FoodCardItem[] = [];

  if (dailyDeals && Array.isArray(dailyDeals.items)) {
    dailyDeals.items.forEach((item: any, idx: number) => {
      const priceNum = Number(item.price ?? item.salesPrice ?? 0);
      const prevNum = item.prevPrice ? Number(item.prevPrice) : undefined;
      cardItems.push({
        id: String(item.id || `deal-${idx}`),
        name: item.title || item.name || 'Hot Food',
        nameBn: item.titleBn || item.nameBn,
        price: priceNum > 0 ? priceNum : 250,
        originalPrice: prevNum && prevNum > priceNum ? prevNum : undefined,
        imageUrl: resolveImageUrl(item.image || item.imageUrl),
        discountBadge: item.discount || item.badge || undefined,
        isHot: true,
        rating: typeof item.rating === 'number' ? item.rating : 4.8,
        reviewsCount: typeof item.reviewsCount === 'number' ? item.reviewsCount : 24,
      });
    });
  }

  if (dealsBanner && typeof dealsBanner === 'object') {
    const banners = Object.values(dealsBanner).filter(Boolean);
    banners.forEach((banner: any, bIdx: number) => {
      const priceNum = Number(banner.price ?? banner.salesPrice ?? 0);
      const prevNum = banner.prevPrice ? Number(banner.prevPrice) : undefined;
      cardItems.push({
        id: String(banner.id || `db-${bIdx}`),
        name: banner.title || banner.name || 'Hot Food Deal',
        nameBn: banner.titleBn || banner.nameBn,
        price: priceNum > 0 ? priceNum : 299,
        originalPrice: prevNum && prevNum > priceNum ? prevNum : undefined,
        imageUrl: resolveImageUrl(banner.image || banner.imageUrl),
        discountBadge:
          (isBangla ? banner.discountBn || banner.discount : banner.discount || banner.discountBn) ||
          banner.badge ||
          undefined,
        isHot: true,
        rating: typeof banner.rating === 'number' ? banner.rating : 4.8,
        reviewsCount: typeof banner.reviewsCount === 'number' ? banner.reviewsCount : 30,
      });
    });
  }

  if (cardItems.length === 0) {
    return null;
  }

  const sectionTitle = isBangla ? 'আজকের হট ফুড' : "Today's Hot Food";
  const sectionBadge = isBangla ? 'অফার' : 'OFFER';

  return (
    <View className="my-4 w-full relative">
      {/* Section Header */}
      <View className="px-4 mb-3 flex-row items-center justify-between gap-2">
        <View className="flex-row items-center gap-2 flex-1">
          <View
            style={{ backgroundColor: '#FF6B001A' }}
            className="w-7 h-7 rounded-full items-center justify-center"
          >
            <Ionicons name="flame" size={16} color="#FF6B00" />
          </View>
          <Text
            numberOfLines={1}
            className={`text-base sm:text-lg font-black tracking-tight shrink ${
              isDarkMode ? 'text-slate-50' : 'text-slate-900'
            }`}
          >
            {sectionTitle}
          </Text>
        </View>

        <View
          style={{ backgroundColor: '#FF6B00' }}
          className="flex-row items-center px-2.5 py-1 rounded-full gap-1"
        >
          <Ionicons name="pricetag" size={11} color="#FFFFFF" />
          <Text className="text-white text-[10px] font-black uppercase tracking-wider">
            {sectionBadge}
          </Text>
        </View>
      </View>

      {/* Horizontal Product Cards Carousel (Manual Swipe, No Autoplay) */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        contentContainerStyle={{
          paddingHorizontal: 16,
          gap: 10,
        }}
      >
        {cardItems.map((item) => (
          <FoodEcommerceCard key={item.id} item={item} cardWidth={164} />
        ))}
      </ScrollView>
    </View>
  );
};
