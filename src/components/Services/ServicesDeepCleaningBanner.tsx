import React from 'react';
import { View, TouchableOpacity, Image, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { AppText as Text } from '../common/AppText';
import { resolveImageUrl } from '../../api/config';

interface ServicesDeepCleaningBannerProps {
  promotion?: any;
  onBookServicePress?: (promo?: any) => void;
}

export const ServicesDeepCleaningBanner: React.FC<ServicesDeepCleaningBannerProps> = ({
  promotion,
  onBookServicePress,
}) => {
  const { isDarkMode } = useTheme();
  const { isBangla, t } = useLanguage();
  const { width } = useWindowDimensions();

  const isWide = width >= 768;

  const badgeText = isBangla
    ? (promotion?.badgeBn || promotion?.badge || (t('verifiedServicesTag') !== 'verifiedServicesTag' ? t('verifiedServicesTag') : 'VERIFIED SERVICES'))
    : (promotion?.badge || promotion?.badgeBn || (t('verifiedServicesTag') !== 'verifiedServicesTag' ? t('verifiedServicesTag') : 'VERIFIED SERVICES'));

  const titleText = isBangla
    ? (promotion?.titleBn || promotion?.title || (t('deepCleaningTitle') !== 'deepCleaningTitle' ? t('deepCleaningTitle') : 'Deep Home Cleaning by Verified Professionals'))
    : (promotion?.title || promotion?.titleBn || (t('deepCleaningTitle') !== 'deepCleaningTitle' ? t('deepCleaningTitle') : 'Deep Home Cleaning by Verified Professionals'));

  const subtitleText = isBangla
    ? (promotion?.subtitleBn || promotion?.subtitle || (t('deepCleaningSub') !== 'deepCleaningSub' ? t('deepCleaningSub') : 'Make your home sparkle. Save 20% on booking home sanitization & cleaning services.'))
    : (promotion?.subtitle || promotion?.subtitleBn || (t('deepCleaningSub') !== 'deepCleaningSub' ? t('deepCleaningSub') : 'Make your home sparkle. Save 20% on booking home sanitization & cleaning services.'));

  const ctaText = isBangla
    ? (promotion?.ctaTextBn || promotion?.ctaText || (t('bookServiceNow') !== 'bookServiceNow' ? t('bookServiceNow') : 'Book Service Now'))
    : (promotion?.ctaText || promotion?.ctaTextBn || (t('bookServiceNow') !== 'bookServiceNow' ? t('bookServiceNow') : 'Book Service Now'));

  const imageUri = promotion?.image ? resolveImageUrl(promotion.image) : '';

  return (
    <View className="my-8 w-full max-w-[1100px] self-center px-4">
      {/* Outer Banner Card */}
      <View
        className={`w-full rounded-[32px] overflow-hidden flex-col md:flex-row items-center justify-between border shadow-sm ${
          isDarkMode
            ? 'bg-slate-900 border-slate-800/60 shadow-none'
            : 'bg-white border-slate-200/50 shadow-slate-200/30'
        }`}
      >
        {/* Left Content Column */}
        <View className="flex-1 p-6 sm:p-10 items-start">
          {/* 1. Verified Services Badge */}
          <View
            className={`px-3.5 py-1 rounded-full border mb-4 ${
              isDarkMode
                ? 'bg-purple-950/80 border-purple-800'
                : 'bg-purple-100/90 border-purple-200'
            }`}
          >
            <Text
              className={`text-[11px] sm:text-xs font-black uppercase tracking-wider ${
                isDarkMode ? 'text-purple-300' : 'text-[#4C1D95]'
              }`}
            >
              {badgeText}
            </Text>
          </View>

          {/* 2. Headline Title */}
          <Text
            className={`text-2xl sm:text-3xl md:text-4xl font-black text-left tracking-tight leading-tight mb-3 ${
              isDarkMode ? 'text-slate-50' : 'text-[#0F172A]'
            }`}
          >
            {titleText}
          </Text>

          {/* 3. Subtitle Description */}
          <Text
            className={`text-xs sm:text-base font-medium text-left leading-relaxed mb-6 max-w-[540px] ${
              isDarkMode ? 'text-slate-300' : 'text-[#475569]'
            }`}
          >
            {subtitleText}
          </Text>

          {/* 4. Action Button */}
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => onBookServicePress?.(promotion)}
            className="bg-[#5B50E6] hover:bg-[#432DD7] flex-row items-center justify-center rounded-2xl px-6 py-3.5 shadow-md shadow-purple-600/25 gap-2"
          >
            <Text className="text-white text-xs sm:text-sm font-extrabold tracking-wide">
              {ctaText}
            </Text>
            <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        {/* Right Image Area */}
        <View className="w-full md:w-[45%] h-[240px] md:h-[360px] relative overflow-hidden bg-slate-100 dark:bg-slate-950 items-center justify-center">
          {imageUri ? (
            <Image
              source={{ uri: imageUri }}
              className="w-full h-full"
              resizeMode="cover"
            />
          ) : (
            <Ionicons name="sparkles" size={56} color="#8B5CF6" />
          )}
        </View>
      </View>
    </View>
  );
};
