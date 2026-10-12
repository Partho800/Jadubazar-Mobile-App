import React, { useRef } from 'react';
import {
  View,
  TouchableOpacity,
  ScrollView,
  Image,
  useWindowDimensions,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { AppText as Text } from '../common/AppText';

export interface PharmacyCategoryItem {
  id: string;
  title?: string;
  titleBn?: string;
  titleKey?: string;
  imageUrl?: string;
  iconName?: keyof typeof Ionicons.glyphMap;
  isDashedRing?: boolean;
}

const DEFAULT_CATEGORIES: PharmacyCategoryItem[] = [
  {
    id: 'medicines',
    titleKey: 'catMedicines',
    title: 'Medicines',
    iconName: 'medkit-outline',
  },
  {
    id: 'health_products',
    titleKey: 'catHealthProducts',
    title: 'Health Products',
    iconName: 'flask-outline',
  },
  {
    id: 'personal_care',
    titleKey: 'catPersonalCare',
    title: 'Personal Care',
    iconName: 'sparkles-outline',
  },
  {
    id: 'mother_baby',
    titleKey: 'catMotherBaby',
    title: 'Mother & Baby',
    iconName: 'happy-outline',
    isDashedRing: true,
  },
  {
    id: 'devices',
    titleKey: 'catDevices',
    title: 'Medical Devices',
    iconName: 'pulse-outline',
  },
  {
    id: 'supplements',
    titleKey: 'catSupplements',
    title: 'Supplements',
    iconName: 'nutrition-outline',
  },
  {
    id: 'diabetes_care',
    titleKey: 'catDiabetesCare',
    title: 'Diabetes Care',
    iconName: 'water-outline',
  },
  {
    id: 'ayurvedic',
    titleKey: 'catAyurvedic',
    title: 'Ayurvedic & Herbal',
    iconName: 'leaf-outline',
  },
];

interface PharmacyShopByCategoryProps {
  categories?: any[];
  groups?: any[];
  onCategoryPress?: (categoryId: string) => void;
  onViewAllPress?: () => void;
}

export const PharmacyShopByCategory: React.FC<PharmacyShopByCategoryProps> = ({
  categories,
  groups,
  onCategoryPress,
  onViewAllPress,
}) => {
  const { isDarkMode } = useTheme();
  const { t, isBangla } = useLanguage();
  const { width } = useWindowDimensions();
  const scrollRef = useRef<ScrollView>(null);
  const scrollX = useRef<number>(0);

  // Map API categories or therapeutic groups if available, otherwise fallback
  const displayCategories: PharmacyCategoryItem[] = [];

  if (Array.isArray(categories) && categories.length > 0) {
    categories.forEach((c: any, idx: number) => {
      displayCategories.push({
        id: String(c.id || c.slug || `cat-${idx}`),
        title: c.name || c.title,
        titleBn: c.nameBn || c.titleBn,
        imageUrl: c.imageUrl || c.image,
        iconName: (c.iconName || c.icon || 'medkit-outline') as keyof typeof Ionicons.glyphMap,
        isDashedRing: idx === 3,
      });
    });
  } else if (Array.isArray(groups) && groups.length > 0) {
    groups.forEach((g: any, idx: number) => {
      displayCategories.push({
        id: String(g.slug || g.id || `grp-${idx}`),
        title: g.name || g.title,
        titleBn: g.nameBn || g.titleBn,
        iconName: 'flask-outline',
      });
    });
  }

  const items = displayCategories.length > 0 ? displayCategories : DEFAULT_CATEGORIES;

  const cardWidth = width >= 640 ? 140 : 120;

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    scrollX.current = event.nativeEvent.contentOffset.x;
  };

  return (
    <View className="my-6 w-full max-w-[1100px] self-center">
      {/* 1. Header Row */}
      <View className="flex-row items-center justify-between px-4 mb-5">
        <Text
          className={`text-xl sm:text-2xl font-black tracking-tight ${
            isDarkMode ? 'text-slate-50' : 'text-[#0F172A]'
          }`}
        >
          {t('shopByCategory')}
        </Text>

        <TouchableOpacity
          activeOpacity={0.7}
          onPress={onViewAllPress}
          className="flex-row items-center gap-1 px-1 py-1"
        >
          <Text
            className={`text-xs sm:text-sm font-extrabold ${
              isDarkMode ? 'text-teal-400' : 'text-[#0F172A]'
            }`}
          >
            {t('viewAll')}
          </Text>
          <Ionicons
            name="chevron-forward"
            size={14}
            color={isDarkMode ? '#2DD4BF' : '#0F172A'}
          />
        </TouchableOpacity>
      </View>

      {/* 2. Horizontal Scrollable Categories */}
      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        contentContainerClassName="px-4 gap-3.5"
      >
        {items.map((item) => {
          const title = isBangla
            ? item.titleBn || item.title || (item.titleKey ? t(item.titleKey) : '')
            : item.title || item.titleBn || (item.titleKey ? t(item.titleKey) : '');

          return (
            <TouchableOpacity
              key={item.id}
              activeOpacity={0.85}
              onPress={() => onCategoryPress?.(item.id)}
              className="items-center w-[100px] sm:w-[120px]"
            >
              {/* Square Card Wrapper */}
              <View
                className={`w-[100px] h-[100px] sm:w-[120px] sm:h-[120px] rounded-xl items-center justify-center shadow-sm border overflow-hidden ${
                  isDarkMode
                    ? 'bg-slate-900 border-slate-800'
                    : 'bg-white border-slate-100 shadow-slate-200/50'
                }`}
              >
                {item.imageUrl ? (
                  <Image
                    source={{ uri: item.imageUrl }}
                    className="w-16 h-16 rounded-xl"
                    resizeMode="contain"
                  />
                ) : item.isDashedRing ? (
                  /* Dashed Circle Outer Ring */
                  <View
                    className={`w-16 h-16 rounded-full border-2 border-dashed border-teal-400/80 items-center justify-center ${
                      isDarkMode ? 'bg-teal-900/40' : 'bg-teal-50'
                    }`}
                  >
                    <Ionicons
                      name={item.iconName || 'medkit-outline'}
                      size={32}
                      color={isDarkMode ? '#2DD4BF' : '#0D9488'}
                    />
                  </View>
                ) : (
                  /* Standard Icon */
                  <View
                    className={`w-16 h-16 rounded-xl items-center justify-center ${
                      isDarkMode ? 'bg-teal-900/40' : 'bg-teal-50'
                    }`}
                  >
                    <Ionicons
                      name={item.iconName || 'medkit-outline'}
                      size={34}
                      color={isDarkMode ? '#2DD4BF' : '#0D9488'}
                    />
                  </View>
                )}
              </View>

              {/* Category Title Below Card */}
              <Text
                numberOfLines={2}
                className={`text-xs sm:text-sm font-extrabold text-center mt-2.5 leading-snug ${
                  isDarkMode ? 'text-slate-100' : 'text-[#0F172A]'
                }`}
              >
                {title}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
};
