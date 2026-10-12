import React from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { AppText as Text } from '../common/AppText';

export interface TrustFeatureItem {
  id: string;
  titleKey?: string;
  defaultTitle: string;
  titleBn?: string;
  subKey?: string;
  defaultSub: string;
  subtitleBn?: string;
  iconName: keyof typeof Ionicons.glyphMap;
}

const DEFAULT_TRUST_FEATURES: TrustFeatureItem[] = [
  {
    id: 'licensed_pharmacy',
    titleKey: 'licensedPharmacyTitle',
    defaultTitle: 'Licensed Pharmacy',
    titleBn: 'লাইসেন্সধারী ফার্মেসি',
    subKey: 'licensedPharmacySub',
    defaultSub: '100% certified & reliable',
    subtitleBn: '১০০% প্রত্যয়িত ও নির্ভরযোগ্য',
    iconName: 'person-outline',
  },
  {
    id: 'fast_delivery',
    titleKey: 'fastDeliveryTitle',
    defaultTitle: 'Fast Delivery',
    titleBn: 'দ্রুত ডেলিভারি',
    subKey: 'fastDeliverySub',
    defaultSub: 'Delivering to 19,000+ pin codes',
    subtitleBn: 'নিয়ন্ত্রিত তাপমাত্রায় দ্রুত ডেলিভারি',
    iconName: 'car-outline',
  },
  {
    id: 'genuine_products',
    titleKey: 'genuineProductsTitle',
    defaultTitle: 'Genuine Products',
    titleBn: 'আসল ওষুধ ও সামগ্রী',
    subKey: 'genuineProductsSub',
    defaultSub: 'Sourced from trusted brands',
    subtitleBn: 'বিশ্বস্ত উৎপাদক কোম্পানি থেকে সংগৃহীত',
    iconName: 'shield-checkmark-outline',
  },
  {
    id: 'secure_payments',
    titleKey: 'securePaymentsTrustTitle',
    defaultTitle: 'Secure Payments',
    titleBn: 'নিরাপদ পেমেন্ট',
    subKey: 'securePaymentsTrustSub',
    defaultSub: 'Multiple payment options',
    subtitleBn: 'বিকাশ, কার্ড বা ক্যাশ অন ডেলিভারি',
    iconName: 'lock-closed-outline',
  },
];

interface PharmacyTrustFeaturesProps {
  trustIndicators?: any[];
}

export const PharmacyTrustFeatures: React.FC<PharmacyTrustFeaturesProps> = ({
  trustIndicators,
}) => {
  const { isDarkMode } = useTheme();
  const { t, isBangla } = useLanguage();

  const items: TrustFeatureItem[] = (Array.isArray(trustIndicators) && trustIndicators.length > 0)
    ? trustIndicators.map((ind, idx) => {
        const icons: Array<keyof typeof Ionicons.glyphMap> = [
          'person-outline',
          'car-outline',
          'shield-checkmark-outline',
          'lock-closed-outline',
        ];
        return {
          id: String(ind.id || `ind-${idx}`),
          defaultTitle: ind.title || 'Trust Feature',
          titleBn: ind.titleBn,
          defaultSub: ind.subtitle || '',
          subtitleBn: ind.subtitleBn,
          iconName: icons[idx % icons.length],
        };
      })
    : DEFAULT_TRUST_FEATURES;

  return (
    <View className="my-8 w-full max-w-[1100px] self-center px-4">
      {/* 2x2 Grid Layout */}
      <View className="flex-row flex-wrap justify-between gap-y-4">
        {items.map((item) => {
          const title = isBangla
            ? item.titleBn || item.defaultTitle
            : item.defaultTitle;

          const subtitle = isBangla
            ? item.subtitleBn || item.defaultSub
            : item.defaultSub;

          return (
            <View
              key={item.id}
              className={`w-[48%] md:w-[48.5%] rounded-2xl p-4 sm:p-6 border flex-row items-center gap-3.5 sm:gap-5 shadow-xs ${
                isDarkMode
                  ? 'bg-slate-900 border-slate-800'
                  : 'bg-white border-slate-100 shadow-slate-200/40'
              }`}
            >
              {/* Left Icon Area */}
              <View
                className={`w-12 h-12 sm:w-16 sm:h-16 rounded-2xl items-center justify-center shrink-0 ${
                  isDarkMode ? 'bg-teal-900/60' : 'bg-teal-100'
                }`}
              >
                <Ionicons
                  name={item.iconName}
                  size={34}
                  color={isDarkMode ? '#2DD4BF' : '#0D9488'}
                />
              </View>

              {/* Right Text Details */}
              <View className="flex-1 justify-center">
                <Text
                  className={`text-sm sm:text-lg font-black tracking-tight leading-snug ${
                    isDarkMode ? 'text-slate-100' : 'text-[#0F172A]'
                  }`}
                >
                  {title}
                </Text>

                <Text
                  className={`text-[11px] sm:text-xs font-medium leading-relaxed mt-0.5 ${
                    isDarkMode ? 'text-slate-400' : 'text-slate-500'
                  }`}
                >
                  {subtitle}
                </Text>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
};
