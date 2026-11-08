import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  View,
  ScrollView,
  Image,
  TouchableOpacity,
  useWindowDimensions,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { useCategory } from '../../context/CategoryContext';
import { rootNavigate } from '../../navigation/navigationRef';
import { AppText as Text } from '../common/AppText';
import { PharmacyHeroData } from '../../api/services/pharmacy.service';
import { resolveImageUrl } from '../../api/config';

interface PharmacyHeroProps {
  heroData?: PharmacyHeroData;
  onShopMedicinesPress?: () => void;
  onUploadPrescriptionPress?: () => void;
}

export const PharmacyHero: React.FC<PharmacyHeroProps> = ({
  heroData,
  onShopMedicinesPress,
  onUploadPrescriptionPress,
}) => {
  const { setActiveCategory, setActiveSubCategory } = useCategory();
  const { isDarkMode } = useTheme();
  const { isBangla } = useLanguage();
  const { width } = useWindowDimensions();

  const [activeIndex, setActiveIndex] = useState(0);
  const scrollRef = useRef<ScrollView>(null);
  const autoScrollTimer = useRef<any>(null);

  const bannerWidth = Math.min(width - 24, 1200);
  const bannerHeight = width >= 768 ? 320 : width >= 480 ? 220 : 175;

  // Extract strictly the Pharmacy Hero Section's image(s) from live API response
  const images = useMemo(() => {
    const list: string[] = [];
    const hero = heroData as any;

    if (hero) {
      if (Array.isArray(hero.images)) {
        hero.images.forEach((img: any) => {
          const url = typeof img === 'string' ? img : img?.url || img?.image || img?.imageUrl || img?.bgImage;
          if (url) {
            list.push(resolveImageUrl(url));
          }
        });
      }
      const rawImg = hero.bgImage || hero.image || hero.imageUrl || hero.heroImage;
      if (rawImg && typeof rawImg === 'string' && rawImg.trim().length > 0) {
        list.push(resolveImageUrl(rawImg));
      }
    }

    return Array.from(new Set(list.filter((u) => typeof u === 'string' && u.trim().length > 0)));
  }, [heroData]);

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const contentOffsetX = event.nativeEvent.contentOffset.x;
    const index = Math.round(contentOffsetX / bannerWidth);
    if (index >= 0 && index < images.length && index !== activeIndex) {
      setActiveIndex(index);
    }
  };

  useEffect(() => {
    if (images.length <= 1) return;

    autoScrollTimer.current = setInterval(() => {
      setActiveIndex((prev) => {
        const next = prev === images.length - 1 ? 0 : prev + 1;
        scrollRef.current?.scrollTo({ x: next * bannerWidth, animated: true });
        return next;
      });
    }, 3500);

    return () => {
      if (autoScrollTimer.current) {
        clearInterval(autoScrollTimer.current);
      }
    };
  }, [bannerWidth, images.length]);

  const handleShopMedicinesClick = () => {
    if (onShopMedicinesPress) {
      onShopMedicinesPress();
    }
    setActiveCategory('pharmacy');
    setActiveSubCategory(null);
    try {
      rootNavigate('CategoriesTab');
    } catch (e) {}
  };

  // Dynamic CTA Buttons from API
  const shopMedicinesLabel = isBangla
    ? (heroData?.ctaPrimaryLabelBn || heroData?.ctaPrimaryLabel || 'ওষুধ কিনুন')
    : (heroData?.ctaPrimaryLabel || 'Shop Medicines');

  const uploadPrescriptionLabel = isBangla
    ? (heroData?.ctaSecondaryLabelBn || heroData?.ctaSecondaryLabel || 'প্রেসক্রিপশন আপলোড')
    : (heroData?.ctaSecondaryLabel || 'Upload Prescription');

  return (
    <View className="w-full items-center my-3 px-3">
      {/* 1. Pharmacy Hero Image Carousel (Only images from API) */}
      {images.length > 0 && (
        <View
          style={{ width: bannerWidth, height: bannerHeight }}
          className="rounded-2xl overflow-hidden relative shadow-md bg-slate-100 dark:bg-slate-900 mb-3.5"
        >
          <ScrollView
            ref={scrollRef}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onScroll={handleScroll}
            scrollEventThrottle={16}
            style={{ width: bannerWidth, height: bannerHeight }}
          >
            {images.map((imgUri, idx) => (
              <View
                key={`${imgUri}-${idx}`}
                style={{ width: bannerWidth, height: bannerHeight }}
                className="overflow-hidden"
              >
                <Image
                  source={{ uri: imgUri }}
                  style={{ width: bannerWidth, height: bannerHeight }}
                  resizeMode="cover"
                />
              </View>
            ))}
          </ScrollView>

          {/* Carousel Pagination Dots */}
          {images.length > 1 && (
            <View
              pointerEvents="none"
              className="absolute bottom-2.5 left-0 right-0 flex-row justify-center items-center gap-1.5"
            >
              {images.map((_, i) => (
                <View
                  key={i}
                  style={{
                    width: i === activeIndex ? 18 : 6,
                    height: 6,
                    borderRadius: 3,
                    backgroundColor: i === activeIndex ? '#FFFFFF' : 'rgba(255, 255, 255, 0.5)',
                  }}
                />
              ))}
            </View>
          )}
        </View>
      )}

      {/* 2. Action Buttons: Shop Medicines & Upload Prescription */}
      <View className="flex-row items-center justify-center gap-3.5 w-full max-w-[480px]">
        {/* Primary Button: Shop Medicines */}
        <TouchableOpacity
          activeOpacity={0.88}
          onPress={handleShopMedicinesClick}
          className="flex-1 h-13 bg-[#00897B] flex-row items-center justify-center rounded-full px-6 py-3.5 shadow-lg shadow-teal-700/30 gap-2 cursor-pointer active:scale-95"
        >
          <Text className="text-white text-xs sm:text-sm font-black tracking-wide">
            {shopMedicinesLabel}
          </Text>
          <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
        </TouchableOpacity>

        {/* Secondary Button: Upload Prescription */}
        <TouchableOpacity
          activeOpacity={0.88}
          onPress={onUploadPrescriptionPress}
          className={`flex-1 h-13 flex-row items-center justify-center rounded-full px-6 py-3.5 border shadow-md gap-2 active:scale-95 ${
            isDarkMode
              ? 'bg-slate-900 border-slate-700 shadow-none'
              : 'bg-white border-slate-200 shadow-slate-200/50'
          }`}
        >
          <Text
            className={`text-xs sm:text-sm font-black tracking-wide ${
              isDarkMode ? 'text-white' : 'text-[#0F172A]'
            }`}
          >
            {uploadPrescriptionLabel}
          </Text>
          <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
            <Path
              d="M4 17v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 9l5-5 5 5M12 4v12"
              stroke={isDarkMode ? '#FFFFFF' : '#0F172A'}
              strokeWidth={2.4}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Svg>
        </TouchableOpacity>
      </View>
    </View>
  );
};
