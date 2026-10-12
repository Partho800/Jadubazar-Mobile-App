import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  View,
  TouchableOpacity,
  Image,
  ScrollView,
  useWindowDimensions,
  NativeSyntheticEvent,
  NativeScrollEvent,
  ImageSourcePropType,
  Platform,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { AppText as Text } from '../common/AppText';
import { resolveImageUrl } from '../../api/config';

export interface BannerSlide {
  id: string;
  source?: ImageSourcePropType;
  imageUrl?: string;
  alt?: string;
  title?: string;
  titleBn?: string;
  subtitle?: string;
  subtitleBn?: string;
  badge?: string;
  badgeBn?: string;
  discount?: string;
  discountBn?: string;
  ctaText?: string;
  ctaTextBn?: string;
  link?: string;
  gradient?: string;
}

interface FoodBannerCarouselProps {
  banners?: any[] | Record<string, any>;
  dealsBanner?: any;
  dailyDeals?: any;
  onBannerPress?: (slide: BannerSlide) => void;
}

export const FoodBannerCarousel: React.FC<FoodBannerCarouselProps> = ({
  banners,
  dealsBanner,
  dailyDeals,
  onBannerPress,
}) => {
  const { isDarkMode } = useTheme();
  const { isBangla } = useLanguage();
  const { width } = useWindowDimensions();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const scrollRef = useRef<ScrollView>(null);
  const autoScrollTimer = useRef<any>(null);

  // Dynamic image aspect-ratio height calculation
  const containerPadding = 32; // 16px left + 16px right
  const bannerWidth = Math.min(width - containerPadding, 1200);
  const bannerHeight = Math.min(Math.round(bannerWidth / 2.35), 380) + 40;

  // Build dynamic slides from live API
  const slides = useMemo<BannerSlide[]>(() => {
    const list: BannerSlide[] = [];

    // 1. If explicit banners array is provided
    if (Array.isArray(banners) && banners.length > 0) {
      banners.forEach((b: any, idx: number) => {
        if (!b) return;
        const imgUrl = resolveImageUrl(b.image || b.imageUrl || b.bgImage || b.bannerImage || b.banner || '');
        if (imgUrl) {
          list.push({
            id: String(b.id || `banner-${idx}`),
            imageUrl: imgUrl,
            alt: b.title || b.alt || 'Food Delivery Banner',
            title: b.title,
            titleBn: b.titleBn,
            subtitle: b.subtitle,
            subtitleBn: b.subtitleBn,
            badge: b.badge,
            badgeBn: b.badgeBn,
            discount: b.discount,
            discountBn: b.discountBn,
            ctaText: b.ctaText || b.ctaLabel,
            ctaTextBn: b.ctaTextBn || b.ctaLabelBn,
            link: b.link || b.ctaLink,
            gradient: b.gradient,
          });
        }
      });
    }

    // 2. Parse from dealsBanner (object with banner1, banner2 or array)
    const rawDeals = dealsBanner || (banners && typeof banners === 'object' && !Array.isArray(banners) ? banners : null);
    if (rawDeals && typeof rawDeals === 'object') {
      const items = Array.isArray(rawDeals) ? rawDeals : Object.values(rawDeals);
      items.forEach((b: any, idx: number) => {
        if (!b) return;
        const imgUrl = resolveImageUrl(b.image || b.imageUrl || '');
        if (imgUrl && !list.some((existing) => existing.id === String(b.id || `deals-b-${idx}`))) {
          list.push({
            id: String(b.id || `deals-b-${idx}`),
            imageUrl: imgUrl,
            alt: b.title || 'Special Food Deal Banner',
            title: b.title,
            titleBn: b.titleBn,
            subtitle: b.subtitle,
            subtitleBn: b.subtitleBn,
            badge: b.badge,
            badgeBn: b.badgeBn,
            discount: b.discount,
            discountBn: b.discountBn,
            ctaText: b.ctaText || (isBangla ? 'অর্ডার করুন' : 'Order Now'),
            ctaTextBn: b.ctaTextBn || 'অর্ডার করুন',
            link: b.link,
            gradient: b.gradient,
          });
        }
      });
    }

    // 3. Parse top combo banner from dailyDeals (settings.dailyDeals) if available
    if (dailyDeals && (dailyDeals.image || dailyDeals.topBannerTitle)) {
      const imgUrl = resolveImageUrl(dailyDeals.image || '');
      if (imgUrl && !list.some((existing) => existing.imageUrl === imgUrl)) {
        list.push({
          id: 'top-daily-deals-banner',
          imageUrl: imgUrl,
          alt: dailyDeals.topBannerTitle || dailyDeals.title || 'Daily Combos',
          title: dailyDeals.topBannerTitle || dailyDeals.title,
          titleBn: dailyDeals.topBannerTitleBn || dailyDeals.titleBn,
          subtitle: dailyDeals.topBannerSubtitle || dailyDeals.subtitle,
          subtitleBn: dailyDeals.topBannerSubtitleBn || dailyDeals.subtitleBn,
          badge: dailyDeals.badge || 'Daily Deals',
          badgeBn: dailyDeals.badgeBn || 'দৈনিক অফার',
          discount: dailyDeals.discountUpTo ? `Up To ${dailyDeals.discountUpTo}% OFF` : undefined,
          discountBn: dailyDeals.discountUpTo ? `সর্বোচ্চ ${dailyDeals.discountUpTo}% ছাড়` : undefined,
          ctaText: isBangla ? 'অফার দেখুন' : 'Explore Combos',
          ctaTextBn: 'অফার দেখুন',
          link: dailyDeals.topBannerLink || '/products?mode=food&promo=flash',
        });
      }
    }

    // 4. Default fallback banners if API data is not yet available
    if (list.length === 0) {
      list.push(
        {
          id: 'b1',
          source: require('../../assets/images/kacchi-festival-banner.webp'),
          alt: 'Kacchi Biryani Festival Banner',
        },
        {
          id: 'b2',
          source: require('../../assets/images/best-deals-banner (1).webp'),
          alt: 'Best Deals Food Banner',
        }
      );
    }

    return list;
  }, [banners, dealsBanner, dailyDeals, isBangla]);

  // Handle scroll index calculation
  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const contentOffsetX = event.nativeEvent.contentOffset.x;
    const index = Math.round(contentOffsetX / bannerWidth);
    if (index >= 0 && index < slides.length && index !== activeIndex) {
      setActiveIndex(index);
    }
  };

  const scrollToIndex = (index: number) => {
    if (index >= 0 && index < slides.length) {
      scrollRef.current?.scrollTo({ x: index * bannerWidth, animated: true });
      setActiveIndex(index);
    }
  };

  const handlePrev = () => {
    const prevIndex = activeIndex === 0 ? slides.length - 1 : activeIndex - 1;
    scrollToIndex(prevIndex);
  };

  const handleNext = () => {
    const nextIndex = activeIndex === slides.length - 1 ? 0 : activeIndex + 1;
    scrollToIndex(nextIndex);
  };

  // Auto slide effect every 4.5 seconds
  useEffect(() => {
    if (slides.length <= 1) return;

    autoScrollTimer.current = setInterval(() => {
      setActiveIndex((prev) => {
        const next = prev === slides.length - 1 ? 0 : prev + 1;
        scrollRef.current?.scrollTo({ x: next * bannerWidth, animated: true });
        return next;
      });
    }, 4500);

    return () => {
      if (autoScrollTimer.current) {
        clearInterval(autoScrollTimer.current);
      }
    };
  }, [bannerWidth, slides.length]);

  // Handle mouse enter / leave for web hover effect
  const hoverHandlers =
    Platform.OS === 'web'
      ? {
          onMouseEnter: () => setIsHovered(true),
          onMouseLeave: () => setIsHovered(false),
        }
      : {};

  if (slides.length === 0) {
    return null;
  }

  return (
    <View className="my-3 px-4 w-full items-center relative">
      <View
        {...(hoverHandlers as any)}
        style={{ width: bannerWidth, height: bannerHeight }}
        className={`rounded-2xl sm:rounded-3xl overflow-hidden relative shadow-lg border transition-all duration-300 ${
          isDarkMode
            ? 'bg-slate-950 border-amber-900/40 shadow-black/40'
            : 'bg-slate-900 border-amber-600/30 shadow-slate-200'
        }`}
      >
        {/* Banner Images ScrollView */}
        <ScrollView
          ref={scrollRef}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onScroll={handleScroll}
          scrollEventThrottle={16}
          style={{ width: bannerWidth, height: bannerHeight }}
        >
          {slides.map((banner) => {
            const badgeText = isBangla ? banner.badgeBn || banner.badge : banner.badge || banner.badgeBn;
            const titleText = isBangla ? banner.titleBn || banner.title : banner.title || banner.titleBn;
            const subtitleText = isBangla ? banner.subtitleBn || banner.subtitle : banner.subtitle || banner.subtitleBn;
            const discountText = isBangla ? banner.discountBn || banner.discount : banner.discount || banner.discountBn;
            const ctaLabel = isBangla ? banner.ctaTextBn || banner.ctaText || 'অর্ডার করুন' : banner.ctaText || 'Order Now';
            const hasTextOverlay = !!(titleText || badgeText || discountText);

            return (
              <TouchableOpacity
                key={banner.id}
                activeOpacity={0.95}
                onPress={() => onBannerPress?.(banner)}
                style={{ width: bannerWidth, height: bannerHeight }}
                className="relative overflow-hidden"
              >
                {/* Banner Photo from API */}
                <Image
                  source={banner.source ? banner.source : { uri: banner.imageUrl }}
                  style={{ width: bannerWidth, height: bannerHeight }}
                  resizeMode="cover"
                />

                {/* Dynamic Gradient & Promotional Info Overlay from API */}
                {hasTextOverlay && (
                  <>
                    <LinearGradient
                      colors={[
                        'rgba(12, 6, 2, 0.94)',
                        'rgba(18, 9, 3, 0.80)',
                        'rgba(24, 12, 4, 0.42)',
                        'transparent',
                      ]}
                      locations={[0, 0.42, 0.68, 1]}
                      start={{ x: 0, y: 0.5 }}
                      end={{ x: 1, y: 0.5 }}
                      style={StyleSheet.absoluteFill}
                    />

                    <View
                      style={{
                        position: 'absolute',
                        top: 0,
                        bottom: 0,
                        left: 0,
                        width: width < 640 ? '74%' : '58%',
                        paddingLeft: width < 640 ? 16 : 24,
                        paddingRight: 10,
                        paddingTop: width < 640 ? 14 : 20,
                        paddingBottom: width < 640 ? 28 : 34,
                        justifyContent: 'center',
                        zIndex: 10,
                      }}
                    >
                      {/* Badge & Discount Tag */}
                      <View className="flex-row items-center flex-wrap gap-1.5 mb-1.5">
                        {badgeText ? (
                          <View className="px-2 py-0.5 rounded-full bg-amber-500/90 flex-row items-center">
                            <Ionicons name="sparkles" size={10} color="#FFFFFF" style={{ marginRight: 3 }} />
                            <Text className="text-[10px] sm:text-xs font-bold text-white uppercase tracking-wider">
                              {badgeText}
                            </Text>
                          </View>
                        ) : null}

                        {discountText ? (
                          <View className="px-2 py-0.5 rounded-full bg-red-600/90">
                            <Text className="text-[10px] sm:text-xs font-black text-white">
                              {discountText}
                            </Text>
                          </View>
                        ) : null}
                      </View>

                      {/* Main Title from API */}
                      {titleText ? (
                        <Text
                          numberOfLines={2}
                          className="text-white font-black text-sm sm:text-lg md:text-2xl leading-tight"
                          style={{
                            textShadowColor: 'rgba(0, 0, 0, 0.6)',
                            textShadowOffset: { width: 0, height: 1 },
                            textShadowRadius: 3,
                          }}
                        >
                          {titleText}
                        </Text>
                      ) : null}

                      {/* Subtitle from API */}
                      {subtitleText ? (
                        <Text
                          numberOfLines={2}
                          className="text-slate-200/90 text-[11px] sm:text-xs md:text-sm mt-1 leading-snug"
                        >
                          {subtitleText}
                        </Text>
                      ) : null}

                      {/* CTA Action Button */}
                      <View className="mt-2.5 sm:mt-3 flex-row items-center">
                        <View className="px-3 py-1 sm:px-4 sm:py-1.5 rounded-full bg-[#FF6B00] flex-row items-center gap-1 shadow-md active:scale-95">
                          <Text className="text-white font-bold text-[11px] sm:text-xs">
                            {ctaLabel}
                          </Text>
                          <Ionicons name="chevron-forward" size={12} color="#FFFFFF" />
                        </View>
                      </View>
                    </View>
                  </>
                )}
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Left Arrow - Centered vertically on left edge */}
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={handlePrev}
          style={{
            position: 'absolute',
            left: 12,
            top: '50%',
            transform: [{ translateY: -20 }],
            opacity: isHovered ? 1 : 0,
            pointerEvents: isHovered ? 'auto' : 'none',
            zIndex: 40,
          }}
          className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-black/65 dark:bg-black/80 backdrop-blur-md items-center justify-center border border-white/20 shadow-xl active:scale-95 transition-opacity duration-200"
        >
          <Ionicons name="chevron-back" size={22} color="#FFFFFF" />
        </TouchableOpacity>

        {/* Right Arrow - Centered vertically on right edge */}
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={handleNext}
          style={{
            position: 'absolute',
            right: 12,
            top: '50%',
            transform: [{ translateY: -20 }],
            opacity: isHovered ? 1 : 0,
            pointerEvents: isHovered ? 'auto' : 'none',
            zIndex: 40,
          }}
          className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-black/65 dark:bg-black/80 backdrop-blur-md items-center justify-center border border-white/20 shadow-xl active:scale-95 transition-opacity duration-200"
        >
          <Ionicons name="chevron-forward" size={22} color="#FFFFFF" />
        </TouchableOpacity>

        {/* Dark Pill Dots Container at Bottom Center */}
        <View
          style={{
            position: 'absolute',
            bottom: 12,
            left: 0,
            right: 0,
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 40,
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: 'rgba(20, 10, 5, 0.85)',
              paddingHorizontal: 14,
              paddingVertical: 7,
              borderRadius: 9999,
              borderWidth: 1,
              borderColor: 'rgba(255, 255, 255, 0.25)',
              gap: 8,
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.4)',
            }}
          >
            {slides.map((_, index) => {
              const isActive = activeIndex === index;
              return (
                <TouchableOpacity
                  key={index}
                  activeOpacity={0.8}
                  onPress={() => scrollToIndex(index)}
                  style={{
                    width: isActive ? 28 : 10,
                    height: 10,
                    borderRadius: 9999,
                    backgroundColor: isActive ? '#FF6B00' : 'rgba(241, 245, 249, 0.85)',
                  }}
                />
              );
            })}
          </View>
        </View>
      </View>
    </View>
  );
};
