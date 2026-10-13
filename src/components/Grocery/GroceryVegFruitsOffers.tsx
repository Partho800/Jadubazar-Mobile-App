import React from 'react';
import { View, TouchableOpacity, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../../context/LanguageContext';
import { resolveImageUrl } from '../../api/config';
import { AppText as Text } from '../common/AppText';

interface GroceryVegFruitsOffersProps {
  onShopVegPress?: () => void;
  onExploreFruitsPress?: () => void;
  offers?: any[];
}

export const GroceryVegFruitsOffers: React.FC<GroceryVegFruitsOffersProps> = ({
  onShopVegPress,
  onExploreFruitsPress,
  offers,
}) => {
  const { isBangla } = useLanguage();
  const isBengali = isBangla;

  const vegOffer = Array.isArray(offers) && offers.length > 0 ? offers[0] : null;
  const fruitOffer = Array.isArray(offers) && offers.length > 1 ? offers[1] : null;

  if (!vegOffer && !fruitOffer) {
    return null;
  }

  const vegBadge = isBengali ? vegOffer?.badgeBn || vegOffer?.badge || '' : vegOffer?.badge || vegOffer?.badgeBn || '';
  const vegTitle = isBengali ? vegOffer?.titleBn || vegOffer?.title || '' : vegOffer?.title || vegOffer?.titleBn || '';
  const vegSub = isBengali ? vegOffer?.subtitleBn || vegOffer?.subtitle || '' : vegOffer?.subtitle || vegOffer?.subtitleBn || '';
  const vegCta = isBengali ? vegOffer?.ctaTextBn || vegOffer?.ctaText || '' : vegOffer?.ctaText || vegOffer?.ctaTextBn || '';
  const vegImage = resolveImageUrl(vegOffer?.image);

  const fruitBadge = isBengali ? fruitOffer?.badgeBn || fruitOffer?.badge || '' : fruitOffer?.badge || fruitOffer?.badgeBn || '';
  const fruitTitle = isBengali ? fruitOffer?.titleBn || fruitOffer?.title || '' : fruitOffer?.title || fruitOffer?.titleBn || '';
  const fruitSub = isBengali ? fruitOffer?.subtitleBn || fruitOffer?.subtitle || '' : fruitOffer?.subtitle || fruitOffer?.subtitleBn || '';
  const fruitCta = isBengali ? fruitOffer?.ctaTextBn || fruitOffer?.ctaText || '' : fruitOffer?.ctaText || fruitOffer?.ctaTextBn || '';
  const fruitImage = resolveImageUrl(fruitOffer?.image);

  return (
    <View className="my-6 px-4 w-full gap-4">
      {/* 1. FRESH ORGANIC VEGETABLES CARD */}
      {vegOffer ? (
        <TouchableOpacity
          activeOpacity={0.92}
          onPress={onShopVegPress}
          style={{ borderRadius: 24 }}
          className="w-full bg-[#ECFDF5] border border-emerald-100 p-5 sm:p-6 rounded-3xl flex-row items-center justify-between relative overflow-hidden shadow-xs"
        >
          {/* Left Content Area */}
          <View className="flex-1 pr-2 z-10">
            {vegBadge ? (
              <View className="bg-[#D1FAE5] px-2.5 py-0.5 rounded-full self-start mb-2 border border-emerald-200/60">
                <Text className="text-[#047857] text-[10px] font-black tracking-wider uppercase">
                  {vegBadge}
                </Text>
              </View>
            ) : null}

            {vegTitle ? (
              <Text className="text-slate-900 font-extrabold text-base sm:text-xl leading-tight mb-1.5 max-w-[210px] sm:max-w-[300px]">
                {vegTitle}
              </Text>
            ) : null}

            {vegSub ? (
              <Text className="text-slate-600 text-xs sm:text-sm font-semibold mb-3 max-w-[210px] sm:max-w-[300px] leading-4">
                {vegSub}
              </Text>
            ) : null}

            {vegCta ? (
              <View className="bg-[#059669] active:bg-emerald-700 px-4 py-2 rounded-full flex-row items-center gap-1.5 shadow-xs self-start">
                <Text className="text-white text-xs font-black">
                  {vegCta}
                </Text>
                <Ionicons name="arrow-forward" size={14} color="#FFFFFF" />
              </View>
            ) : null}
          </View>

          {/* Right Image Container */}
          {vegImage ? (
            <View className="w-[120px] h-[130px] sm:w-[160px] sm:h-[160px] rounded-2xl overflow-hidden relative opacity-90">
              <Image
                source={{ uri: vegImage }}
                className="w-full h-full"
                resizeMode="cover"
              />
            </View>
          ) : null}
        </TouchableOpacity>
      ) : null}

      {/* 2. FRESH FRUITS FESTIVAL CARD */}
      {fruitOffer ? (
        <TouchableOpacity
          activeOpacity={0.92}
          onPress={onExploreFruitsPress}
          style={{ borderRadius: 24 }}
          className="w-full bg-[#ECFDF5] border border-emerald-100 p-5 sm:p-6 rounded-3xl flex-row items-center justify-between relative overflow-hidden shadow-xs"
        >
          {/* Left Content Area */}
          <View className="flex-1 pr-2 z-10">
            {fruitBadge ? (
              <View className="bg-[#D1FAE5] px-2.5 py-0.5 rounded-full self-start mb-2 border border-emerald-200/60">
                <Text className="text-[#047857] text-[10px] font-black tracking-wider uppercase">
                  {fruitBadge}
                </Text>
              </View>
            ) : null}

            {fruitTitle ? (
              <Text className="text-slate-900 font-extrabold text-base sm:text-xl leading-tight mb-1.5 max-w-[210px] sm:max-w-[300px]">
                {fruitTitle}
              </Text>
            ) : null}

            {fruitSub ? (
              <Text className="text-slate-600 text-xs sm:text-sm font-semibold mb-3 max-w-[210px] sm:max-w-[300px] leading-4">
                {fruitSub}
              </Text>
            ) : null}

            {fruitCta ? (
              <View className="bg-[#059669] active:bg-emerald-700 px-4 py-2 rounded-full flex-row items-center gap-1.5 shadow-xs self-start">
                <Text className="text-white text-xs font-black">
                  {fruitCta}
                </Text>
                <Ionicons name="arrow-forward" size={14} color="#FFFFFF" />
              </View>
            ) : null}
          </View>

          {/* Right Image Container */}
          {fruitImage ? (
            <View className="w-[120px] h-[130px] sm:w-[160px] sm:h-[160px] rounded-2xl overflow-hidden relative opacity-90">
              <Image
                source={{ uri: fruitImage }}
                className="w-full h-full"
                resizeMode="cover"
              />
            </View>
          ) : null}
        </TouchableOpacity>
      ) : null}
    </View>
  );
};
