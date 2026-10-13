import React from 'react';
import { View, TouchableOpacity, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../../context/LanguageContext';
import { resolveImageUrl } from '../../api/config';
import { AppText as Text } from '../common/AppText';

interface GroceryMeatFishBannersProps {
  onMeatPress?: () => void;
  onFishPress?: () => void;
  banners?: any;
}

export const GroceryMeatFishBanners: React.FC<GroceryMeatFishBannersProps> = ({
  onMeatPress,
  onFishPress,
  banners,
}) => {
  const { isBangla } = useLanguage();
  const isBengali = isBangla;

  const meat = banners?.meatBanner;
  const fish = banners?.fishBanner;

  if (!meat && !fish) {
    return null;
  }

  const meatTitle = isBengali ? meat?.titleBn || meat?.title || '' : meat?.title || meat?.titleBn || '';
  const meatHeadline = isBengali ? meat?.subtitleBn || meat?.subtitle || '' : meat?.subtitle || meat?.subtitleBn || '';
  const meatBadge = isBengali ? meat?.badgeBn || meat?.badge || '' : meat?.badge || meat?.badgeBn || '';
  const meatImage = resolveImageUrl(meat?.image);
  const meatCta = isBengali ? meat?.ctaTextBn || meat?.ctaText || '' : meat?.ctaText || meat?.ctaTextBn || '';

  const fishTitle = isBengali ? fish?.titleBn || fish?.title || '' : fish?.title || fish?.titleBn || '';
  const fishHeadline = isBengali ? fish?.subtitleBn || fish?.subtitle || '' : fish?.subtitle || fish?.subtitleBn || '';
  const fishBadge = isBengali ? fish?.badgeBn || fish?.badge || '' : fish?.badge || fish?.badgeBn || '';
  const fishImage = resolveImageUrl(fish?.image);
  const fishCta = isBengali ? fish?.ctaTextBn || fish?.ctaText || '' : fish?.ctaText || fish?.ctaTextBn || '';

  return (
    <View className="my-6 px-4 w-full gap-4">
      {/* 1. TOP BANNER: FRESH MEAT */}
      {meat ? (
        <TouchableOpacity
          activeOpacity={0.92}
          onPress={onMeatPress}
          style={{ borderRadius: 24 }}
          className="w-full bg-[#F59E0B] p-5 sm:p-6 rounded-3xl flex-row items-center justify-between relative overflow-hidden shadow-md"
        >
          {/* Subtle Decorative Dotted Grid Effect */}
          <View className="absolute inset-0 opacity-15 flex-row flex-wrap gap-3 p-3">
            {Array.from({ length: 40 }).map((_, i) => (
              <View key={i} className="w-1.5 h-1.5 rounded-full bg-white" />
            ))}
          </View>

          {/* Left Content Area */}
          <View className="flex-1 pr-2 z-10 justify-center">
            {meatTitle ? (
              <Text className="font-serif italic text-white text-2xl sm:text-3xl md:text-4xl drop-shadow-xs font-bold">
                {meatTitle}
              </Text>
            ) : null}
            {meatHeadline ? (
              <Text className="font-black text-[#DC2626] text-3xl sm:text-4xl md:text-5xl leading-tight mb-3 tracking-tight">
                {meatHeadline}
              </Text>
            ) : null}

            {meatCta ? (
              <View className="flex-row items-center">
                <View className="bg-[#DC2626] active:bg-red-700 px-4 sm:px-5 py-2 sm:py-2.5 rounded-full flex-row items-center gap-1.5 shadow-md">
                  <Text className="text-white text-xs sm:text-sm font-black uppercase tracking-wider">
                    {meatCta}
                  </Text>
                  <Ionicons name="arrow-forward" size={15} color="#FFFFFF" />
                </View>
              </View>
            ) : null}
          </View>

          {/* Right Image Container */}
          {meatImage ? (
            <View className="w-[125px] h-[125px] sm:w-[160px] sm:h-[160px] md:w-[180px] md:h-[180px] rounded-2xl border-2 border-white/50 overflow-hidden relative shadow-md z-10 bg-slate-900">
              {meatBadge ? (
                <View className="bg-[#DC2626] px-2.5 py-0.5 rounded-full absolute top-2 right-2 z-20 shadow-sm border border-white/20">
                  <Text className="text-white text-[9px] sm:text-[10px] font-black tracking-wider uppercase">
                    {meatBadge}
                  </Text>
                </View>
              ) : null}

              <Image
                source={{ uri: meatImage }}
                className="w-full h-full"
                resizeMode="cover"
              />
            </View>
          ) : null}
        </TouchableOpacity>
      ) : null}

      {/* 2. BOTTOM BANNER: FRESH FISH */}
      {fish ? (
        <TouchableOpacity
          activeOpacity={0.92}
          onPress={onFishPress}
          style={{ borderRadius: 24 }}
          className="w-full bg-[#34D399] p-5 sm:p-6 rounded-3xl flex-row items-center justify-between relative overflow-hidden shadow-md"
        >
          {/* Subtle Decorative Dotted Grid Effect */}
          <View className="absolute inset-0 opacity-15 flex-row flex-wrap gap-3 p-3">
            {Array.from({ length: 40 }).map((_, i) => (
              <View key={i} className="w-1.5 h-1.5 rounded-full bg-white" />
            ))}
          </View>

          {/* Left Image Container */}
          {fishImage ? (
            <View className="w-[125px] h-[125px] sm:w-[160px] sm:h-[160px] md:w-[180px] md:h-[180px] rounded-2xl border-2 border-white/50 overflow-hidden relative shadow-md z-10 bg-slate-900">
              {fishBadge ? (
                <View className="bg-[#064E3B] px-2.5 py-0.5 rounded-full absolute top-2 left-2 z-20 shadow-sm border border-white/20">
                  <Text className="text-white text-[9px] sm:text-[10px] font-black tracking-wider uppercase">
                    {fishBadge}
                  </Text>
                </View>
              ) : null}

              <Image
                source={{ uri: fishImage }}
                className="w-full h-full"
                resizeMode="cover"
              />
            </View>
          ) : null}

          {/* Right Content Area */}
          <View className="flex-1 pl-2 z-10 justify-center items-end">
            {fishTitle ? (
              <Text className="font-serif italic text-white text-2xl sm:text-3xl md:text-4xl drop-shadow-xs font-bold text-right">
                {fishTitle}
              </Text>
            ) : null}
            {fishHeadline ? (
              <Text className="font-black text-white text-3xl sm:text-4xl md:text-5xl leading-tight mb-3 tracking-tight text-right">
                {fishHeadline}
              </Text>
            ) : null}

            {fishCta ? (
              <View className="flex-row items-center">
                <View className="bg-[#047857] active:bg-emerald-800 px-4 sm:px-5 py-2 sm:py-2.5 rounded-full flex-row items-center gap-1.5 shadow-md">
                  <Text className="text-white text-xs sm:text-sm font-black uppercase tracking-wider">
                    {fishCta}
                  </Text>
                  <Ionicons name="arrow-forward" size={15} color="#FFFFFF" />
                </View>
              </View>
            ) : null}
          </View>
        </TouchableOpacity>
      ) : null}
    </View>
  );
};
