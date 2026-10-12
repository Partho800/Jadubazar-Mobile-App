import React, { useRef, useState } from 'react';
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
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { AppText as Text } from '../common/AppText';
import { resolveImageUrl } from '../../api/config';

export interface DailyDealCard {
  id: string;
  gradientColors: readonly [string, string, ...string[]];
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
  tncText: string;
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
  onDealPress,
}) => {
  const { isDarkMode } = useTheme();
  const { t, isBangla } = useLanguage();
  const { width } = useWindowDimensions();
  const scrollRef = useRef<ScrollView>(null);
  const scrollX = useRef<number>(0);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const cardWidth = width >= 640 ? 360 : 315;
  const cardHeight = width >= 640 ? 142 : 128;
  const cardStep = cardWidth + 16;

  // Curated vibrant gradient and background palettes for deal cards
  const gradientPalettes: Array<readonly [string, string, ...string[]]> = [
    ['#DC2626', '#FF6B00'],
    ['#EA580C', '#F97316'],
    ['#7C3AED', '#EC4899'],
    ['#059669', '#0D9488'],
    ['#D97706', '#E11D48'],
  ];
  const bgPalette = ['#FDE6D2', '#FEE2E2', '#F3E8FF', '#CCFBF1', '#FEF3C7'];

  // Parse items from API dailyDeals and dealsBanner
  const displayDeals: DailyDealCard[] = [];

  if (dailyDeals && Array.isArray(dailyDeals.items)) {
    dailyDeals.items.forEach((item: any, idx: number) => {
      displayDeals.push({
        id: String(item.id || `deal-${idx}`),
        gradientColors: gradientPalettes[idx % gradientPalettes.length],
        title: item.discount ? item.discount : `৳${item.price}`,
        titleBn: item.discount ? item.discount : `৳${item.price}`,
        dealTitle: item.title,
        dealTitleBn: item.titleBn,
        subtitle: isBangla ? item.titleBn || item.title : item.title || item.titleBn,
        subtitleBn: item.titleBn,
        description: item.subtitle,
        descriptionBn: item.subtitleBn,
        code: item.code || `DEAL${idx + 1}0`,
        tag: isBangla ? item.badgeBn || item.badge : item.badge || item.badgeBn,
        tagBn: item.badgeBn,
        brandBadges: item.badge ? [String(item.badge).toUpperCase()] : undefined,
        imageUrl: resolveImageUrl(item.image),
        price: item.price,
        prevPrice: item.prevPrice,
        imageBgColor: bgPalette[idx % bgPalette.length],
        tncText: 'T&Cs apply.',
        tncTextBn: 'শর্ত প্রযোজ্য।',
      });
    });
  }

  // Also include banners from dealsBanner if present
  if (dealsBanner && typeof dealsBanner === 'object') {
    const banners = Object.values(dealsBanner).filter(Boolean);
    banners.forEach((banner: any, bIdx: number) => {
      const idx = displayDeals.length;
      displayDeals.push({
        id: String(banner.id || `db-${bIdx}`),
        gradientColors: gradientPalettes[(idx + 1) % gradientPalettes.length],
        title: isBangla ? banner.discountBn || banner.discount : banner.discount || banner.discountBn,
        dealTitle: banner.title,
        dealTitleBn: banner.titleBn,
        subtitle: isBangla ? banner.titleBn || banner.title : banner.title || banner.titleBn,
        description: banner.subtitle,
        descriptionBn: banner.subtitleBn,
        code: banner.id === 'fb1' ? 'PIZZA50' : 'BIRYANI',
        tag: isBangla ? banner.badgeBn || banner.badge : banner.badge || banner.badgeBn,
        brandBadges: banner.badge ? [String(banner.badge).toUpperCase()] : undefined,
        imageUrl: resolveImageUrl(banner.image),
        imageBgColor: bgPalette[(idx + 1) % bgPalette.length],
        tncText: 'T&Cs apply.',
        tncTextBn: 'শর্ত প্রযোজ্য।',
      });
    });
  }

  if (displayDeals.length === 0) {
    return null;
  }

  const handleScrollPrev = () => {
    const targetX = Math.max(0, scrollX.current - cardStep);
    scrollRef.current?.scrollTo({ x: targetX, animated: true });
  };

  const handleScrollNext = () => {
    scrollRef.current?.scrollTo({ x: scrollX.current + cardStep, animated: true });
  };

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    scrollX.current = event.nativeEvent.contentOffset.x;
  };

  const handleCopyCode = (code: string) => {
    setCopiedCode(code);
    setTimeout(() => {
      setCopiedCode(null);
    }, 2000);
  };

  const sectionTitle = isBangla
    ? dailyDeals?.titleBn || 'আজকের স্পেশাল কম্বো অফার'
    : dailyDeals?.title || 'Your daily deals';

  const sectionBadge = isBangla
    ? dailyDeals?.badgeBn || dailyDeals?.badge
    : dailyDeals?.badge || dailyDeals?.badgeBn;

  return (
    <View className="my-5 w-full relative">
      {/* 1. Header Section Title & Live Badge from API */}
      <View className="px-4 mb-3.5 flex-row items-center justify-between flex-wrap gap-2">
        <View className="flex-row items-center gap-2">
          <Ionicons name="flame" size={24} color="#EA580C" />
          <Text
            numberOfLines={1}
            className={`text-xl sm:text-2xl font-black tracking-tight ${
              isDarkMode ? 'text-slate-50' : 'text-slate-900'
            }`}
          >
            {sectionTitle}
          </Text>
        </View>

        {sectionBadge ? (
          <View className="flex-row items-center bg-orange-100 dark:bg-orange-950/80 border border-orange-200 dark:border-orange-800 px-3 py-1 rounded-full">
            <Ionicons name="time-outline" size={13} color="#EA580C" style={{ marginRight: 4 }} />
            <Text className="text-orange-600 dark:text-orange-400 text-xs font-black">
              {sectionBadge}
            </Text>
          </View>
        ) : null}
      </View>

      {/* 2. Carousel Container with Floating Side Arrows */}
      <View className="relative w-full">
        {/* Left Floating Nav Button */}
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={handleScrollPrev}
          style={{
            position: 'absolute',
            left: 6,
            top: '40%',
            transform: [{ translateY: -20 }],
            zIndex: 30,
          }}
          className={`w-10 h-10 rounded-full items-center justify-center border shadow-md active:scale-95 ${
            isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'
          }`}
        >
          <Ionicons
            name="chevron-back"
            size={22}
            color={isDarkMode ? '#F8FAFC' : '#0F172A'}
          />
        </TouchableOpacity>

        {/* Right Floating Nav Button */}
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={handleScrollNext}
          style={{
            position: 'absolute',
            right: 6,
            top: '40%',
            transform: [{ translateY: -20 }],
            zIndex: 30,
          }}
          className={`w-10 h-10 rounded-full items-center justify-center border shadow-md active:scale-95 ${
            isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'
          }`}
        >
          <Ionicons
            name="chevron-forward"
            size={22}
            color={isDarkMode ? '#F8FAFC' : '#0F172A'}
          />
        </TouchableOpacity>

        {/* Horizontal Cards ScrollView */}
        <ScrollView
          ref={scrollRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          onScroll={handleScroll}
          scrollEventThrottle={16}
          style={{ flexGrow: 0 }}
          contentContainerStyle={{
            paddingHorizontal: 16,
            flexDirection: 'row',
            alignItems: 'flex-start',
            gap: 16,
          }}
        >
          {displayDeals.map((deal) => {
            const cardTitle = isBangla ? deal.titleBn || deal.title : deal.title;
            const cardSubtitle = isBangla ? deal.subtitleBn || deal.subtitle : deal.subtitle;
            const cardTag = isBangla ? deal.tagBn || deal.tag : deal.tag;
            const cardTnc = isBangla ? deal.tncTextBn || deal.tncText : deal.tncText;

            return (
              <View
                key={deal.id}
                style={{
                  width: cardWidth,
                  flexShrink: 0,
                }}
                className="flex-col gap-1.5 shrink-0"
              >
                {/* Card Container */}
                <TouchableOpacity
                  activeOpacity={0.92}
                  onPress={() => onDealPress?.(deal)}
                  style={{
                    width: cardWidth,
                    height: cardHeight,
                    borderRadius: 15,
                  }}
                  className="overflow-hidden relative shadow-md shrink-0"
                >
                  {/* Gradient Background */}
                  <LinearGradient
                    colors={deal.gradientColors}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={{
                      position: 'absolute',
                      top: 0,
                      bottom: 0,
                      left: 0,
                      right: 0,
                    }}
                  />

                  {/* Main Card Content Layout */}
                  <View className="w-full h-full flex-row items-center justify-between z-10">
                    {/* Left Column: Title, Subtitle, Code & Tag */}
                    <View className="flex-1 h-full p-3.5 sm:p-4 flex-col justify-between pr-2">
                      {/* Top Row: Brand Badges if available */}
                      {deal.brandBadges && deal.brandBadges.length > 0 ? (
                        <View className="flex-row items-center flex-wrap gap-1">
                          {deal.brandBadges.map((badge, idx) => (
                            <View
                              key={idx}
                              className="bg-white px-1.5 py-0.5 rounded-full shadow-xs"
                            >
                              <Text className="text-[9px] sm:text-[10px] font-black text-[#EA580C] uppercase">
                                {badge}
                              </Text>
                            </View>
                          ))}
                        </View>
                      ) : (
                        <View />
                      )}

                      {/* Middle Row: Main Title, Price & Subtitle */}
                      <View className="my-0.5">
                        <View className="flex-row items-center gap-2">
                          <Text
                            numberOfLines={1}
                            className="text-white text-xl sm:text-2xl font-black drop-shadow-sm leading-tight"
                          >
                            {cardTitle}
                          </Text>
                          {deal.price ? (
                            <View className="bg-black/30 px-2 py-0.5 rounded-full">
                              <Text className="text-amber-300 text-xs font-black">
                                ৳{deal.price}
                              </Text>
                            </View>
                          ) : null}
                        </View>
                        <Text
                          numberOfLines={1}
                          className="text-white/95 text-xs font-bold mt-0.5"
                        >
                          {cardSubtitle}
                        </Text>
                      </View>

                      {/* Bottom Row: White Code Pill & Dark Tag */}
                      <View className="gap-1 flex-row items-center">
                        {/* White Code Pill Container */}
                        <TouchableOpacity
                          activeOpacity={0.8}
                          onPress={() => handleCopyCode(deal.code)}
                          className="bg-white px-2.5 py-1 rounded-full flex-row items-center gap-1 shadow-sm self-start"
                        >
                          <Text
                            style={{ color: '#94A3B8' }}
                            className="text-[9px] sm:text-[10px] font-extrabold uppercase"
                          >
                            CODE |
                          </Text>
                          <Text
                            style={{ color: '#0F172A' }}
                            className="text-[11px] sm:text-xs font-black tracking-wide"
                          >
                            {copiedCode === deal.code ? 'COPIED!' : deal.code}
                          </Text>
                          <Ionicons
                            name={copiedCode === deal.code ? 'checkmark-circle' : 'copy-outline'}
                            size={12}
                            color={copiedCode === deal.code ? '#16A34A' : '#64748B'}
                          />
                        </TouchableOpacity>

                        {/* Dark Tag Badge */}
                        {cardTag && (
                          <View className="bg-[#18181B] px-2.5 py-1 rounded-full self-start">
                            <Text className="text-white text-[9px] sm:text-[10px] font-black">
                              {cardTag}
                            </Text>
                          </View>
                        )}
                      </View>
                    </View>

                    {/* Right Column: Full-Height Curved Food Image Container */}
                    <View
                      style={{
                        width: '46%',
                        height: '100%',
                        backgroundColor: deal.imageBgColor || '#FDE6D2',
                        borderTopLeftRadius: 22,
                        borderBottomLeftRadius: 22,
                        borderTopRightRadius: 15,
                        borderBottomRightRadius: 15,
                      }}
                      className="overflow-hidden shadow-inner shrink-0 justify-center items-center"
                    >
                      <Image
                        source={{ uri: deal.imageUrl }}
                        style={{
                          width: '100%',
                          height: '100%',
                        }}
                        resizeMode="cover"
                      />
                    </View>
                  </View>
                </TouchableOpacity>

                {/* Bottom T&Cs text outside card */}
                <Text className="text-slate-400 dark:text-slate-500 text-[11px] font-medium ml-1">
                  {cardTnc}
                </Text>
              </View>
            );
          })}
        </ScrollView>
      </View>
    </View>
  );
};
