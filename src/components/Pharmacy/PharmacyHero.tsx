import React from 'react';
import {
  View,
  TouchableOpacity,
  useWindowDimensions,
  Image,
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

  // 1. Dynamic Badge
  const badgeText = isBangla
    ? (heroData?.badgeBn || heroData?.badge || 'আপনার সুস্বাস্থ্য, আমাদের অগ্রাধিকার')
    : (heroData?.badge || 'YOUR HEALTH, OUR PRIORITY');

  // 2. Dynamic Headline
  const dynamicTitle = isBangla
    ? (heroData?.titleBn || heroData?.title)
    : (heroData?.title || heroData?.titleBn);

  // 3. Dynamic Subtitle
  const subtitleText = isBangla
    ? (heroData?.subtitleBn || heroData?.subtitle || 'আসল ওষুধ, নির্ভরযোগ্য ব্র্যান্ড ও অভিজ্ঞ ফার্মাসিস্ট সেবা সরাসরি আপনার ঠিকানায়।')
    : (heroData?.subtitle || 'Genuine medicines, trusted brands & expert care delivered to your doorstep.');

  // 4. Dynamic CTA Buttons
  const shopMedicinesLabel = isBangla
    ? (heroData?.ctaPrimaryLabelBn || heroData?.ctaPrimaryLabel || 'ওষুধ কিনুন')
    : (heroData?.ctaPrimaryLabel || 'Shop Medicines');

  const uploadPrescriptionLabel = isBangla
    ? (heroData?.ctaSecondaryLabelBn || heroData?.ctaSecondaryLabel || 'প্রেসক্রিপশন আপলোড')
    : (heroData?.ctaSecondaryLabel || 'Upload Prescription');

  // 5. Dynamic Bullet Features
  const rawBullets =
    heroData?.bulletFeatures ||
    heroData?.trustFeatures ||
    heroData?.features;

  const defaultBullets = [
    {
      id: 'genuine',
      title: '100% Genuine Products',
      titleBn: '১০০% আসল প্রোডাক্ট',
      icon: 'shield',
      color: '#00897B',
    },
    {
      id: 'delivery',
      title: 'Fast & Reliable Delivery',
      titleBn: 'দ্রুত ও নির্ভরযোগ্য ডেলিভারি',
      icon: 'delivery',
      color: '#EA580C',
    },
    {
      id: 'payments',
      title: 'Secure Payments',
      titleBn: 'নিরাপদ পেমেন্ট',
      icon: 'payment',
      color: '#D97706',
    },
    {
      id: 'support',
      title: 'Expert Support',
      titleBn: 'বিশেষজ্ঞ পরামর্শ',
      icon: 'support',
      color: '#00897B',
    },
  ];

  const bulletList = Array.isArray(rawBullets) && rawBullets.length > 0
    ? rawBullets
    : defaultBullets;

  const renderBulletIcon = (iconName?: string, color?: string) => {
    const norm = (iconName || '').toLowerCase();
    if (norm.includes('deliv') || norm.includes('truck') || norm.includes('car') || norm.includes('ship')) {
      return (
        <Svg width={19} height={19} viewBox="0 0 24 24" fill="none">
          <Path
            d="M1 4h14v11H1V4zM15 8h4l3 3v4h-7V8z"
            stroke={color || '#EA580C'}
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Path
            d="M5.5 19a2 2 0 100-4 2 2 0 000 4zM17.5 19a2 2 0 100-4 2 2 0 000 4z"
            stroke={color || '#EA580C'}
            strokeWidth={1.8}
          />
        </Svg>
      );
    }
    if (norm.includes('pay') || norm.includes('lock') || norm.includes('secur')) {
      return (
        <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
          <Path
            d="M5 11h14v10H5V11z"
            stroke={color || '#D97706'}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Path
            d="M8 11V7a4 4 0 018 0v4"
            stroke="#334155"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Path
            d="M12 15v2"
            stroke={color || '#D97706'}
            strokeWidth={2}
            strokeLinecap="round"
          />
        </Svg>
      );
    }
    if (
      norm.includes('headset') ||
      norm.includes('support') ||
      norm.includes('agent') ||
      norm.includes('person') ||
      norm.includes('expert')
    ) {
      return <Ionicons name="headset" size={18} color={color || '#00897B'} />;
    }
    return (
      <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
        <Path
          d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"
          stroke={color || '#00897B'}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path
          d="M9 12l2 2 4-4"
          stroke={color || '#00897B'}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    );
  };

  // 6. Dynamic Customer Avatars (from API)
  const apiAvatars: string[] = (
    heroData?.avatarImages ||
    heroData?.avatars ||
    heroData?.customerAvatars ||
    []
  ).filter((img) => typeof img === 'string' && img.trim().length > 0);

  // 7. Dynamic Trust Count & Rating
  const trustedText = isBangla
    ? (heroData?.trustedTextBn || heroData?.trustedText || (heroData?.trustedByBn || heroData?.trustedBy || '৩+ মিলিয়ন গ্রাহকের আস্থা'))
    : (heroData?.trustedText || heroData?.trustedBy || 'Trusted by 3M+ Customers');

  const ratingScore = String(heroData?.rating || heroData?.ratingScore || '4.8');
  const ratingVal = parseFloat(ratingScore) || 5;
  const numStars = Math.min(5, Math.max(1, Math.round(ratingVal)));

  const reviewsText = isBangla
    ? (heroData?.reviewsTextBn || heroData?.reviewsText || (heroData?.reviewsCount ? `(${heroData.reviewsCount}+ রিভিউ)` : '(২৫K+ রিভিউ)'))
    : (heroData?.reviewsText || (heroData?.reviewsCount ? `(${heroData.reviewsCount}+ reviews)` : '(25K+ reviews)'));

  // 8. Dynamic Hero Image (from API)
  const heroImageUri =
    heroData?.bgImage ||
    heroData?.image ||
    heroData?.heroImage ||
    heroData?.illustration;

  return (
    <View
      className={`w-full overflow-hidden px-4 pt-7 pb-4 items-center ${
        isDarkMode ? 'bg-slate-950' : 'bg-[#F4FAF8]'
      }`}
    >
      <View className="w-full max-w-[1000px] items-center">
        {/* 1. Top Pill Badge: YOUR HEALTH, OUR PRIORITY */}
        <View
          className={`flex-row items-center justify-center px-4 py-1.5 rounded-full border mb-4 shadow-xs ${
            isDarkMode
              ? 'bg-teal-950/70 border-teal-800'
              : 'bg-[#E8FAF4] border-[#B2EAD9]'
          }`}
        >
          <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" style={{ marginRight: 6 }}>
            <Path
              d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
              stroke={isDarkMode ? '#2DD4BF' : '#00897B'}
              strokeWidth={2}
            />
            <Path
              d="M7 12h2l1.5-2.5 2 5 1.5-2.5H17"
              stroke={isDarkMode ? '#2DD4BF' : '#00897B'}
              strokeWidth={1.8}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Svg>
          <Text
            className={`text-xs sm:text-sm font-black uppercase tracking-wider ${
              isDarkMode ? 'text-teal-300' : 'text-[#00897B]'
            }`}
          >
            {badgeText}
          </Text>
        </View>

        {/* 2. Main Headline: Dynamic from API */}
        <View className="flex-row flex-wrap items-center justify-center mb-3">
          {(() => {
            if (!dynamicTitle) {
              return (
                <>
                  <Text
                    style={{ color: '#00897B' }}
                    className="text-3xl sm:text-4xl md:text-5xl font-black text-center tracking-tight leading-tight"
                  >
                    {isBangla ? 'উন্নত স্বাস্থ্য, ' : 'Better Health, '}
                  </Text>
                  <Text
                    style={{ color: isDarkMode ? '#FFFFFF' : '#0F172A' }}
                    className="text-3xl sm:text-4xl md:text-5xl font-black text-center tracking-tight leading-tight"
                  >
                    {isBangla ? 'প্রতিদিনের নিশ্চয়তা।' : 'Delivered Daily.'}
                  </Text>
                </>
              );
            }
            if (dynamicTitle.includes(',')) {
              const parts = dynamicTitle.split(',');
              const part1 = parts[0].trim();
              const part2 = parts.slice(1).join(',').trim();
              return (
                <>
                  <Text
                    style={{ color: '#00897B' }}
                    className="text-3xl sm:text-4xl md:text-5xl font-black text-center tracking-tight leading-tight"
                  >
                    {part1},
                  </Text>{' '}
                  <Text
                    style={{ color: isDarkMode ? '#FFFFFF' : '#0F172A' }}
                    className="text-3xl sm:text-4xl md:text-5xl font-black text-center tracking-tight leading-tight"
                  >
                    {part2}
                  </Text>
                </>
              );
            }
            return (
              <Text
                style={{ color: isDarkMode ? '#FFFFFF' : '#0F172A' }}
                className="text-3xl sm:text-4xl md:text-5xl font-black text-center tracking-tight leading-tight"
              >
                {dynamicTitle}
              </Text>
            );
          })()}
        </View>

        {/* 3. Subtitle: Dynamic from API */}
        <Text
          className={`text-xs sm:text-sm md:text-base font-medium text-center max-w-[580px] leading-relaxed mb-6 ${
            isDarkMode ? 'text-slate-300' : 'text-slate-600'
          }`}
        >
          {subtitleText}
        </Text>

        {/* 4. Four Bullet Features Grid (Dynamic from API) */}
        <View className="flex-row flex-wrap justify-center items-center gap-x-8 sm:gap-x-12 gap-y-3 mb-7 max-w-[580px]">
          {bulletList.map((bullet: any, idx: number) => {
            const label = isBangla
              ? (bullet.titleBn || bullet.title)
              : (bullet.title || bullet.titleBn);
            return (
              <View key={bullet.id || idx} className="flex-row items-center gap-2 w-[46%] sm:w-auto">
                {renderBulletIcon(bullet.icon, bullet.color)}
                <Text
                  className={`text-xs sm:text-sm font-black ${
                    isDarkMode ? 'text-slate-200' : 'text-slate-800'
                  }`}
                >
                  {label}
                </Text>
              </View>
            );
          })}
        </View>

        {/* 5. CTA Action Buttons (Shop Medicines & Upload Prescription) */}
        <View className="flex-row items-center justify-center gap-3.5 mb-7 w-full max-w-[480px]">
          {/* Primary Button */}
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

          {/* Secondary Button */}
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

        {/* 6. Social Proof / Customer Rating (Dynamic from API) */}
        <View className="flex-row items-center justify-center gap-3 mb-6">
          {/* Dynamic Overlapping Avatars from API */}
          <View className="flex-row items-center">
            {apiAvatars.length > 0 ? (
              apiAvatars.slice(0, 3).map((imgUri, idx) => (
                <View
                  key={idx}
                  className={`w-8 h-8 rounded-full border-2 border-white dark:border-slate-900 bg-slate-200 overflow-hidden ${
                    idx > 0 ? '-ml-2.5' : ''
                  }`}
                >
                  <Image
                    source={{ uri: resolveImageUrl(imgUri) }}
                    className="w-full h-full"
                    resizeMode="cover"
                  />
                </View>
              ))
            ) : (
              [
                { bg: '#00897B', color: '#FFFFFF' },
                { bg: '#2563EB', color: '#FFFFFF' },
                { bg: '#D97706', color: '#FFFFFF' },
              ].map((item, idx) => (
                <View
                  key={idx}
                  style={{ backgroundColor: item.bg }}
                  className={`w-8 h-8 rounded-full border-2 border-white dark:border-slate-900 items-center justify-center overflow-hidden ${
                    idx > 0 ? '-ml-2.5' : ''
                  }`}
                >
                  <Ionicons name="person" size={14} color="#FFFFFF" />
                </View>
              ))
            )}
          </View>

          {/* Dynamic Rating Info */}
          <View>
            <Text
              className={`text-xs sm:text-sm font-extrabold ${
                isDarkMode ? 'text-slate-100' : 'text-slate-900'
              }`}
            >
              {trustedText}
            </Text>
            <View className="flex-row items-center gap-1 mt-0.5">
              <Text
                className={`text-xs font-black ${
                  isDarkMode ? 'text-slate-50' : 'text-slate-900'
                }`}
              >
                {ratingScore}
              </Text>
              <View className="flex-row items-center">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Ionicons
                    key={s}
                    name={s <= numStars ? 'star' : 'star-outline'}
                    size={13}
                    color="#00897B"
                  />
                ))}
              </View>
              <Text
                className={`text-[11px] font-medium ml-1 ${
                  isDarkMode ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                {reviewsText}
              </Text>
            </View>
          </View>
        </View>

        {/* 7. Visual Showcase with Soft Mint Circle Blob */}
        <View className="w-full max-w-[550px] relative items-center justify-center py-2">
          {/* Mint Circle Background Accent */}
          <View
            style={{
              width: Math.min(width - 40, 320),
              height: Math.min(width - 40, 320),
              borderRadius: 9999,
              backgroundColor: isDarkMode ? 'rgba(0, 137, 123, 0.15)' : 'rgba(0, 137, 123, 0.12)',
              position: 'absolute',
              top: 20,
            }}
          />

          {/* Pharmacy Pharmacist Showcase Illustration (Dynamic from API) */}
          <Image
            source={
              heroImageUri
                ? { uri: resolveImageUrl(heroImageUri) }
                : require('../../assets/images/image (10).webp')
            }
            className="w-full h-80"
            resizeMode="contain"
          />
        </View>
      </View>
    </View>
  );
};
