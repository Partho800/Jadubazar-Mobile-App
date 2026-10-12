import React from 'react';
import { View, Image, TouchableOpacity, ImageBackground } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { AppText as Text } from '../common/AppText';
import { FoodHeroData } from '../../api/services/food.service';
import { resolveImageUrl } from '../../api/config';

interface FoodHeroProps {
  heroData?: FoodHeroData;
  onOrderOnlinePress?: () => void;
  onViewMenuPress?: () => void;
}

export const FoodHero: React.FC<FoodHeroProps> = ({
  heroData,
  onOrderOnlinePress,
  onViewMenuPress,
}) => {
  const { isDarkMode } = useTheme();
  const { t, isBangla } = useLanguage();

  // Dynamic values from ERP API resolved via .env
  const bgImageUri = resolveImageUrl(
    heroData?.bgImage ||
    '/api/files/cmuzaxxf90000ml01l3dik9lj/food-hero-full-bg.jpg'
  );

  const badgeText = heroData
    ? (isBangla ? heroData.badgeBn || heroData.badge : heroData.badge || heroData.badgeBn)
    : t('bigFlavorFastDelivery');

  const titleText = heroData
    ? (isBangla ? heroData.titleBn || heroData.title : heroData.title || heroData.titleBn)
    : `${t('fastFoodTitle')} ${t('madeFreshForYou')}`;

  const subtitleText = heroData
    ? (isBangla ? heroData.subtitleBn || heroData.subtitle : heroData.subtitle || heroData.subtitleBn)
    : t('foodHeroSub');

  const ctaPrimaryLabel = heroData
    ? (isBangla ? heroData.ctaPrimaryLabelBn || heroData.ctaPrimaryLabel : heroData.ctaPrimaryLabel || heroData.ctaPrimaryLabelBn)
    : t('orderOnline');

  const ctaSecondaryLabel = heroData
    ? (isBangla ? heroData.ctaSecondaryLabelBn || heroData.ctaSecondaryLabel : heroData.ctaSecondaryLabel || heroData.ctaSecondaryLabelBn)
    : t('viewMenu');

  const deliveryEstimate = heroData
    ? (isBangla ? heroData.deliveryTimeEstimateBn || heroData.deliveryTimeEstimate : heroData.deliveryTimeEstimate || heroData.deliveryTimeEstimateBn)
    : null;

  const happyCustomersText = heroData
    ? (isBangla ? heroData.happyCustomersBn || heroData.happyCustomers : heroData.happyCustomers || heroData.happyCustomersBn)
    : t('joinHappyCustomers');

  const ratingScore = heroData?.reviewsScore ?? 4.9;

  // Dynamic promo badge text from API
  const promoBadgeText = heroData?.showPromoBadge
    ? isBangla
      ? `${heroData.promoBadgePrefixBn || ''} ${heroData.promoBadgeValueBn || ''} ${heroData.promoBadgeSuffixBn || ''}`.trim()
      : `${heroData.promoBadgePrefix || ''} ${heroData.promoBadgeValue || ''} ${heroData.promoBadgeSuffix || ''}`.trim()
    : null;

  // Dynamic Trust signals from ERP API
  const mapTrustIcon = (iconName?: string): any => {
    const icon = String(iconName || '').toLowerCase();
    if (icon.includes('bike') || icon.includes('delivery')) return 'bicycle-outline';
    if (icon.includes('leaf') || icon.includes('fresh')) return 'leaf-outline';
    if (icon.includes('flame') || icon.includes('hot')) return 'flame-outline';
    if (icon.includes('tag') || icon.includes('price')) return 'pricetag-outline';
    if (icon.includes('smile') || icon.includes('satisfaction')) return 'happy-outline';
    return 'shield-checkmark-outline';
  };

  const trustSignals = (heroData?.trustSignals && heroData.trustSignals.length > 0)
    ? heroData.trustSignals.slice(0, 4)
    : [
        {
          id: 'ts-1',
          iconName: 'bicycle-outline',
          title: t('foodFastDelivery'),
          description: t('foodFastDeliverySub'),
        },
        {
          id: 'ts-2',
          iconName: 'leaf-outline',
          title: t('foodFreshIngredients'),
          description: t('foodFreshIngredientsSub'),
        },
        {
          id: 'ts-3',
          iconName: 'flame-outline',
          title: t('foodHotTasty'),
          description: t('foodHotTastySub'),
        },
        {
          id: 'ts-4',
          iconName: 'pricetag-outline',
          title: t('foodBestPrices'),
          description: t('foodBestPricesSub'),
        },
      ];

  return (
    <View className="w-full relative mb-6 overflow-hidden">
      {/* 1. Main Background Image Banner from API */}
      <ImageBackground
        source={{ uri: bgImageUri }}
        className="w-full min-h-[460px] sm:min-h-[520px] justify-center items-center px-4 pt-10 pb-16 relative"
        resizeMode="cover"
      >
        {/* Top Smooth Transition Fade */}
        <LinearGradient
          colors={
            isDarkMode
              ? ['#0F172A', 'rgba(15,23,42,0.6)', 'transparent']
              : ['#FFFFFF', 'rgba(255,255,255,0.7)', 'transparent']
          }
          locations={[0, 0.45, 1]}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: 55,
            zIndex: 5,
          }}
          pointerEvents="none"
        />

        {/* Dark Gradient Overlay for Contrast */}
        <View className="absolute inset-0 bg-black/65" />

        {/* Content Container */}
        <View className="z-10 items-center max-w-[560px] text-center">
          {/* Promo Badge from API if present */}
          {promoBadgeText ? (
            <View
              style={{ backgroundColor: heroData?.promoBadgeBg || '#EA580C' }}
              className="px-3.5 py-1 rounded-full mb-2.5 flex-row items-center gap-1.5 shadow-md"
            >
              <Ionicons name="sparkles" size={13} color="#FFFFFF" />
              <Text className="text-white text-xs font-black uppercase tracking-wider">
                {promoBadgeText}
              </Text>
            </View>
          ) : null}

          {/* Top Tagline from API */}
          {badgeText ? (
            <Text className="font-serif italic text-[#FBBF24] text-xs sm:text-base font-bold tracking-wider mb-2 text-center">
              {badgeText}
            </Text>
          ) : null}

          {/* Main Headline from API */}
          <Text className="text-center font-black text-2xl sm:text-4xl md:text-5xl leading-tight uppercase tracking-tight mb-2 text-white">
            {titleText}
          </Text>

          {/* Subtitle from API */}
          {subtitleText ? (
            <Text className="text-slate-200 text-xs sm:text-sm md:text-base font-semibold text-center my-3 leading-snug max-w-[480px]">
              {subtitleText}
            </Text>
          ) : null}

          {/* Action Buttons Row */}
          <View className="flex-row items-center justify-center gap-3 my-4 flex-wrap">
            {/* ORDER ONLINE Button */}
            <TouchableOpacity
              activeOpacity={0.88}
              onPress={onOrderOnlinePress}
              className="bg-[#F59E0B] active:bg-amber-600 px-6 sm:px-7 py-3 rounded-full flex-row items-center gap-2 shadow-lg"
            >
              <Text className="text-slate-950 text-xs sm:text-sm font-black uppercase tracking-wider">
                {ctaPrimaryLabel}
              </Text>
              <Ionicons name="arrow-forward" size={16} color="#0F172A" />
            </TouchableOpacity>

            {/* VIEW MENU Button */}
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={onViewMenuPress}
              className="border-2 border-white/90 active:bg-white/20 px-6 sm:px-7 py-3 rounded-full flex-row items-center gap-1.5 shadow-xs"
            >
              <Text className="text-white text-xs sm:text-sm font-black uppercase tracking-wider">
                {ctaSecondaryLabel}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Delivery Estimate & Social Proof Row */}
          <View className="flex-row items-center justify-center gap-3 mt-2 flex-wrap">
            {deliveryEstimate ? (
              <View className="flex-row items-center bg-white/15 px-3 py-1 rounded-full border border-white/20">
                <Ionicons name="flash" size={13} color="#FBBF24" style={{ marginRight: 4 }} />
                <Text className="text-amber-300 text-[11px] sm:text-xs font-bold">
                  {deliveryEstimate}
                </Text>
              </View>
            ) : null}

            {/* Customer Rating & Social Proof */}
            <View className="flex-row items-center gap-1.5 bg-black/30 px-3 py-1 rounded-full border border-white/10">
              <View className="flex-row items-center gap-0.5">
                {Array.from({ length: 5 }).map((_, idx) => (
                  <Ionicons key={idx} name="star" size={11} color="#F59E0B" />
                ))}
              </View>
              <Text className="text-amber-300 text-[11px] sm:text-xs font-black">
                {ratingScore}
              </Text>
              <Text className="text-slate-200 text-[11px] sm:text-xs font-semibold">
                • {happyCustomersText}
              </Text>
            </View>
          </View>
        </View>
      </ImageBackground>

      {/* 2. Floating Feature Box Overlapping Bottom Banner (From API trustSignals) */}
      <View className="px-4">
        <View
          style={{ borderRadius: 24 }}
          className={`w-full p-4 sm:p-5 shadow-2xl border -mt-12 sm:-mt-16 z-20 ${
            isDarkMode
              ? 'bg-slate-900 border-slate-800'
              : 'bg-white border-slate-100'
          }`}
        >
          <View className="flex-row flex-wrap sm:flex-nowrap justify-between gap-y-4 gap-x-2">
            {trustSignals.map((item: any, idx: number) => {
              const itemTitle = isBangla
                ? item.titleBn || item.title
                : item.title || item.titleBn;
              const itemSubtitle = isBangla
                ? item.descriptionBn || item.description || item.subtitle
                : item.description || item.descriptionBn || item.subtitle;
              const iconName = item.iconName || mapTrustIcon(item.icon);

              return (
                <View key={item.id || idx} className="w-[48%] sm:w-[24%] items-center text-center">
                  <View
                    style={{ backgroundColor: isDarkMode ? '#451A03' : '#FFEDD5' }}
                    className="w-12 h-12 rounded-full items-center justify-center mb-2 shadow-xs"
                  >
                    <Ionicons name={iconName} size={24} color="#FF6B00" />
                  </View>
                  <Text
                    numberOfLines={1}
                    className={`text-xs font-extrabold uppercase text-center mb-0.5 ${
                      isDarkMode ? 'text-slate-100' : 'text-slate-900'
                    }`}
                  >
                    {itemTitle}
                  </Text>
                  <Text
                    numberOfLines={2}
                    className={`text-[10px] sm:text-xs text-center font-medium leading-3.5 ${
                      isDarkMode ? 'text-slate-400' : 'text-slate-500'
                    }`}
                  >
                    {itemSubtitle}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>
      </View>
    </View>
  );
};
