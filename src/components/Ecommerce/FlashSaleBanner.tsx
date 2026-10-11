import React, { useState, useEffect } from 'react';
import {
  View,
  TouchableOpacity,
  Image,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useLanguage } from '../../context/LanguageContext';
import { AppText as Text } from '../common/AppText';
import { resolveImageUrl } from '../../api/config';

interface FlashSaleBannerProps {
  banner?: any;
  onShopSalePress?: () => void;
}

export const FlashSaleBanner: React.FC<FlashSaleBannerProps> = ({
  banner,
  onShopSalePress,
}) => {
  const { width } = useWindowDimensions();
  const { t, isBangla } = useLanguage();

  const [timeLeft, setTimeLeft] = useState({
    hours: banner?.hoursLeft ?? 2,
    minutes: banner?.minutesLeft ?? 15,
    seconds: banner?.secondsLeft ?? 45,
  });

  useEffect(() => {
    if (banner) {
      setTimeLeft({
        hours: banner.hoursLeft ?? 2,
        minutes: banner.minutesLeft ?? 15,
        seconds: banner.secondsLeft ?? 45,
      });
    }
  }, [banner?.hoursLeft, banner?.minutesLeft, banner?.secondsLeft]);

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev.seconds > 0) return { ...prev, seconds: prev.seconds - 1 };
        if (prev.minutes > 0)
          return { ...prev, minutes: prev.minutes - 1, seconds: 59 };
        if (prev.hours > 0)
          return { ...prev, hours: prev.hours - 1, minutes: 59, seconds: 59 };
        return prev;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatNumber = (num: number) => (num < 10 ? `0${num}` : `${num}`);

  if (!banner) {
    return null;
  }

  const badgeText = isBangla
    ? (banner?.badgeBn || banner?.badge || '')
    : (banner?.badge || '');

  const headlineText = isBangla
    ? (banner?.titleBn || banner?.title || '')
    : (banner?.title || '');

  const subtitleText = isBangla
    ? (banner?.subtitleBn || banner?.subtitle || '')
    : (banner?.subtitle || '');

  const ctaText = isBangla
    ? (banner?.ctaTextBn || banner?.ctaText || t('shopSale'))
    : (banner?.ctaText || banner?.ctaTextBn || t('shopSale'));

  return (
    <View className="mx-4 mb-11 relative">
      <LinearGradient
        colors={['#1D5BD8', '#2563EB', '#1E40AF']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ borderRadius: 28, padding: width < 380 ? 20 : 24, overflow: 'hidden' }}
        className="relative shadow-xl"
      >
        {/* Left Side Content Column */}
        <View className="max-w-[58%] sm:max-w-[62%] z-10">
          {/* Top Pill Badge */}
          <View className="self-start bg-white/15 border border-white/40 px-3.5 py-1 rounded-full mb-3">
            <Text className="text-white text-[11px] font-black tracking-widest uppercase">
              {badgeText}
            </Text>
          </View>

          {/* Headline */}
          <Text className="text-white text-2xl sm:text-3xl font-black tracking-tight leading-tight mb-2">
            {headlineText}
          </Text>

          {/* Subtitle */}
          {subtitleText ? (
            <Text className="text-white/85 text-xs font-semibold leading-5 mb-4">
              {subtitleText}
            </Text>
          ) : null}

          {/* Live Countdown Timer Boxes */}
          <View className="flex-row items-center gap-1.5 mb-5">
            {/* Hours Box */}
            <View className="w-12 h-12 sm:w-14 sm:h-14 bg-white/25 rounded-2xl items-center justify-center border border-white/20 shadow-sm">
              <Text className="text-white text-base sm:text-lg font-black leading-tight">
                {formatNumber(timeLeft.hours)}
              </Text>
              <Text className="text-white/90 text-[8px] sm:text-[9px] font-extrabold tracking-wider mt-0.5">
                {t('hoursLabel')}
              </Text>
            </View>

            <Text className="text-white text-base font-black px-0.5 mb-2">:</Text>

            {/* Minutes Box */}
            <View className="w-12 h-12 sm:w-14 sm:h-14 bg-white/25 rounded-2xl items-center justify-center border border-white/20 shadow-sm">
              <Text className="text-white text-base sm:text-lg font-black leading-tight">
                {formatNumber(timeLeft.minutes)}
              </Text>
              <Text className="text-white/90 text-[8px] sm:text-[9px] font-extrabold tracking-wider mt-0.5">
                {t('minsLabel')}
              </Text>
            </View>

            <Text className="text-white text-base font-black px-0.5 mb-2">:</Text>

            {/* Seconds Box */}
            <View className="w-12 h-12 sm:w-14 sm:h-14 bg-white/25 rounded-2xl items-center justify-center border border-white/20 shadow-sm">
              <Text className="text-white text-base sm:text-lg font-black leading-tight">
                {formatNumber(timeLeft.seconds)}
              </Text>
              <Text className="text-white/90 text-[8px] sm:text-[9px] font-extrabold tracking-wider mt-0.5">
                {t('secsLabel')}
              </Text>
            </View>
          </View>

          {/* CTA Shop Sale Button */}
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={onShopSalePress}
            style={{
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.2,
              shadowRadius: 8,
              elevation: 4,
            }}
            className="self-start bg-white px-5 py-3 rounded-full flex-row items-center gap-2"
          >
            <Text className="text-[#1D5BD8] text-xs sm:text-sm font-black tracking-wide">
              {ctaText}
            </Text>
            <Ionicons name="arrow-forward" size={16} color="#1D5BD8" />
          </TouchableOpacity>
        </View>

        {/* Right Tilted Featured Product Image */}
        {banner?.image || banner?.imageUrl ? (
          <View
            style={{
              position: 'absolute',
              right: width < 380 ? -10 : 5,
              top: width < 380 ? 15 : 10,
              transform: [{ rotate: '10deg' }],
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 12 },
              shadowOpacity: 0.35,
              shadowRadius: 16,
              elevation: 10,
              zIndex: 20,
              borderRadius: 16,
              overflow: 'hidden',
            }}
            className="w-44 h-56 sm:w-52 sm:h-64"
          >
            <Image
              source={{
                uri: resolveImageUrl(banner.image || banner.imageUrl),
              }}
              style={{ width: '100%', height: '100%' }}
              resizeMode="cover"
            />
          </View>
        ) : null}
      </LinearGradient>
    </View>
  );
};

