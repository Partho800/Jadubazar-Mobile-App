import React from 'react';
import {
  View,
  TouchableOpacity,
  ImageBackground,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useLanguage } from '../../context/LanguageContext';
import { AppText as Text } from '../common/AppText';
import { resolveImageUrl } from '../../api/config';

interface SummerCollectionBannerProps {
  banner?: any;
  onShopCollectionPress?: () => void;
}

export const SummerCollectionBanner: React.FC<SummerCollectionBannerProps> = ({
  banner,
  onShopCollectionPress,
}) => {
  const { width } = useWindowDimensions();
  const { t, isBangla } = useLanguage();

  const rawBg = banner?.image || banner?.bgImage || banner?.imageUrl || '';
  const bgUri = resolveImageUrl(rawBg);

  if (!banner || !bgUri) {
    return null;
  }

  const badgeText = isBangla
    ? (banner?.badgeBn || banner?.badge || '')
    : (banner?.badge || '');

  const titleText = isBangla
    ? (banner?.titleBn || banner?.title || '')
    : (banner?.title || '');

  const subText = isBangla
    ? (banner?.subtitleBn || banner?.subtitle || '')
    : (banner?.subtitle || '');

  const ctaLabel = isBangla
    ? (banner?.ctaTextBn || banner?.ctaText || banner?.cta?.labelBn || banner?.cta?.label || 'কালেকশন দেখুন')
    : (banner?.ctaText || banner?.cta?.label || banner?.ctaTextBn || 'Explore Now');

  const discountBadge = isBangla
    ? (banner?.discountBadgeBn || banner?.discountBadge || '')
    : (banner?.discountBadge || '');

  return (
    <View className="mx-4 mb-11">
      <View
        style={{
          borderRadius: 28,
          overflow: 'hidden',
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 8 },
          shadowOpacity: 0.15,
          shadowRadius: 16,
          elevation: 6,
        }}
      >
        <ImageBackground
          source={{ uri: bgUri }}
          style={{ width: '100%', minHeight: 340 }}
          imageStyle={{ resizeMode: 'cover' }}
          resizeMode="cover"
        >
          {/* Dark Overlay Gradient for maximum text legibility */}
          <LinearGradient
            colors={[
              'rgba(15, 23, 42, 0.85)',
              'rgba(15, 23, 42, 0.65)',
              'rgba(15, 23, 42, 0.35)',
            ]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={{
              width: '100%',
              minHeight: 340,
              padding: width < 380 ? 20 : 28,
              justifyContent: 'center',
            }}
          >
            {/* Content Column */}
            <View className="max-w-[85%] sm:max-w-[70%]">
              {/* Top Pill Badges */}
              <View className="flex-row items-center gap-2 mb-4">
                {badgeText ? (
                  <View className="self-start bg-white/20 border border-white/25 px-4 py-1.5 rounded-full backdrop-blur-md">
                    <Text className="text-white text-[11px] sm:text-xs font-black tracking-widest uppercase">
                      {badgeText}
                    </Text>
                  </View>
                ) : null}
                {discountBadge ? (
                  <View className="self-start bg-rose-500/90 px-3 py-1 rounded-full shadow-sm">
                    <Text className="text-white text-[11px] sm:text-xs font-black tracking-wide">
                      {discountBadge}
                    </Text>
                  </View>
                ) : null}
              </View>

              {/* Main Headline */}
              <Text className="text-white text-3xl sm:text-4xl font-black tracking-tight leading-tight mb-3">
                {titleText}
              </Text>

              {/* Description */}
              <Text className="text-white/90 text-xs sm:text-sm font-semibold leading-relaxed mb-6 max-w-[280px]">
                {subText}
              </Text>

              {/* Action Button */}
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={onShopCollectionPress}
                style={{
                  shadowColor: '#2563EB',
                  shadowOffset: { width: 0, height: 6 },
                  shadowOpacity: 0.35,
                  shadowRadius: 10,
                  elevation: 5,
                }}
                className="self-start bg-blue-600 px-6 py-3.5 rounded-full flex-row items-center gap-2.5"
              >
                <Text className="text-white text-xs sm:text-sm font-black tracking-wide">
                  {ctaLabel}
                </Text>
                <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          </LinearGradient>
        </ImageBackground>
      </View>
    </View>
  );
};
