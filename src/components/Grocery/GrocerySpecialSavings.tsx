import React, { useState } from 'react';
import {
  View,
  TouchableOpacity,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { resolveImageUrl } from '../../api/config';
import { AppText as Text } from '../common/AppText';

interface GrocerySpecialSavingsProps {
  onViewAllPress?: () => void;
  data?: any;
  noMargin?: boolean;
}

export const GrocerySpecialSavings: React.FC<GrocerySpecialSavingsProps> = ({
  onViewAllPress,
  data,
  noMargin = false,
}) => {
  const { isDarkMode } = useTheme();
  const { t, isBangla } = useLanguage();
  const isBengali = isBangla;

  const [imageError, setImageError] = useState(false);

  // Title: Default to "Special Savings!" or Bengali equivalent
  const defaultTitle = t('specialSavingsTitle') || (isBengali ? 'বিশেষ ছাড় ও অফার!' : 'Special Savings!');
  const title = (isBengali ? (data?.titleBn || data?.title) : (data?.title || data?.titleBn)) || defaultTitle;

  // Image resolution from API result
  const resolvedUri = data?.image ? resolveImageUrl(data.image) : null;
  const isInvalidUrl = !resolvedUri || resolvedUri.includes('/grocery/best-deals-banner.jpg');
  const imageSource = !isInvalidUrl && !imageError && resolvedUri ? { uri: resolvedUri } : null;

  // Badge text: Use discount percentage if available, or "BIG SALE"
  const badgeText = data?.discountUpTo
    ? `${data.discountUpTo}%\n${isBengali ? 'ছাড়' : 'OFF'}`
    : (t('bigSaleText') || (isBengali ? 'বিশাল\nছাড়' : 'BIG\nSALE'));

  // Button text
  const buttonText = t('viewAllSpecialSavings') || (isBengali ? 'সব বিশেষ ছাড় দেখুন' : 'VIEW ALL SPECIAL SAVINGS');

  return (
    <View className={noMargin ? 'w-full' : 'mx-4 my-6'}>
      {/* Outer Card Wrapper */}
      <View
        className={`rounded-3xl border shadow-md overflow-hidden ${
          isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-[#F8FAFC] border-slate-200/80'
        }`}
      >
        {/* 1. Top Red Header Banner (Full width top curved banner) */}
        <View className="bg-[#E11D48] pt-4 pb-7 px-4 items-center justify-center relative">
          <Text className="text-white text-xl sm:text-2xl font-black italic tracking-wide text-center">
            {title}
          </Text>
        </View>

        {/* 2. White/Content Area with Top Rounded Arch (Overlapping the red header bottom) */}
        <View
          className={`-mt-4 rounded-t-3xl p-4 sm:p-5 ${
            isDarkMode ? 'bg-slate-900' : 'bg-[#F8FAFC]'
          }`}
        >
          {/* Center Product Image Box with Floating BIG SALE Badge */}
          <View className="w-full max-w-[460px] h-[260px] sm:h-[320px] rounded-2xl overflow-hidden self-center relative mb-5 items-center justify-center bg-white shadow-sm border border-slate-100 dark:border-slate-800 p-2">
            {imageSource ? (
              <Image
                source={imageSource}
                onError={() => setImageError(true)}
                className="w-full h-full"
                resizeMode="contain"
              />
            ) : (
              <View className="w-full h-full items-center justify-center bg-rose-50 dark:bg-rose-950/20 rounded-xl">
                <Ionicons name="basket-outline" size={64} color="#E11D48" />
              </View>
            )}

            {/* Floating BIG SALE Round Red Badge at Bottom Right */}
            <View className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-[#E11D48] absolute bottom-3 right-3 items-center justify-center shadow-lg border-2 border-white transform rotate-[-8deg] z-10">
              <Text className="text-white font-black text-[11px] sm:text-xs tracking-wider text-center leading-3">
                {badgeText}
              </Text>
            </View>
          </View>

          {/* 3. Bottom Action Button: VIEW ALL SPECIAL SAVINGS ➔ */}
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={onViewAllPress}
            className="w-full h-12 sm:h-14 bg-[#E11D48] flex-row items-center justify-center rounded-2xl shadow-lg shadow-rose-600/35 gap-2 px-4"
          >
            <Text
              numberOfLines={1}
              className="text-white font-black text-xs sm:text-sm tracking-wider uppercase"
            >
              {buttonText}
            </Text>
            <Ionicons name="chevron-forward" size={18} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

