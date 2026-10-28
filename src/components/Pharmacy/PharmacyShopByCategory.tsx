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
import { resolveImageUrl } from '../../api/config';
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

interface PharmacyCategoryCardProps {
  item: PharmacyCategoryItem;
  title: string;
  isDarkMode: boolean;
  onPress?: () => void;
}

const PharmacyCategoryCard: React.FC<PharmacyCategoryCardProps> = ({
  item,
  title,
  isDarkMode,
  onPress,
}) => {
  const [imageError, setImageError] = React.useState(false);
  const showImage = Boolean(item.imageUrl) && !imageError;

  return (
    <TouchableOpacity
      activeOpacity={0.88}
      onPress={onPress}
      style={{ borderRadius: 16 }}
      className={`w-[115px] sm:w-[135px] rounded-2xl border overflow-hidden shadow-xs ${
        isDarkMode
          ? 'bg-slate-900 border-slate-800'
          : 'bg-white border-slate-200/80 shadow-slate-200/40'
      }`}
    >
      {/* Full Width Image at Top with No Space at Top, Left, Right */}
      {showImage ? (
        <View
          style={{
            width: '100%',
            aspectRatio: 1,
            borderTopLeftRadius: 16,
            borderTopRightRadius: 16,
          }}
          className="overflow-hidden bg-slate-100 dark:bg-slate-800"
        >
          <Image
            source={{ uri: item.imageUrl }}
            style={{ width: '100%', height: '100%' }}
            resizeMode="cover"
            onError={() => setImageError(true)}
          />
        </View>
      ) : item.isDashedRing ? (
        /* Dashed Circle Outer Ring Fallback */
        <View
          style={{
            width: '100%',
            aspectRatio: 1,
            borderTopLeftRadius: 16,
            borderTopRightRadius: 16,
          }}
          className={`items-center justify-center border-b border-dashed border-teal-400/40 ${
            isDarkMode ? 'bg-teal-950/60' : 'bg-teal-50'
          }`}
        >
          <View className="w-14 h-14 rounded-full border-2 border-dashed border-teal-400/80 items-center justify-center">
            <Ionicons
              name={item.iconName || 'medkit-outline'}
              size={28}
              color={isDarkMode ? '#2DD4BF' : '#0D9488'}
            />
          </View>
        </View>
      ) : (
        /* Standard Icon Fallback */
        <View
          style={{
            width: '100%',
            aspectRatio: 1,
            borderTopLeftRadius: 16,
            borderTopRightRadius: 16,
          }}
          className={`items-center justify-center ${
            isDarkMode ? 'bg-teal-950/60' : 'bg-teal-50'
          }`}
        >
          <Ionicons
            name={item.iconName || 'medkit-outline'}
            size={34}
            color={isDarkMode ? '#2DD4BF' : '#0D9488'}
          />
        </View>
      )}

      {/* Category Title Inside Card at Bottom */}
      <View className="p-2 sm:p-2.5 items-center justify-center min-h-[46px]">
        <Text
          numberOfLines={2}
          className={`text-xs sm:text-sm font-extrabold text-center leading-snug ${
            isDarkMode ? 'text-slate-100' : 'text-[#0F172A]'
          }`}
        >
          {title}
        </Text>
      </View>
    </TouchableOpacity>
  );
};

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
        imageUrl: c.imageUrl ? resolveImageUrl(c.imageUrl) : (c.image ? resolveImageUrl(c.image) : undefined),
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
        imageUrl: g.imageUrl ? resolveImageUrl(g.imageUrl) : (g.image ? resolveImageUrl(g.image) : undefined),
        iconName: 'flask-outline',
      });
    });
  }

  const items = displayCategories.length > 0 ? displayCategories : DEFAULT_CATEGORIES;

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
        contentContainerStyle={{ paddingHorizontal: 16, gap: 14 }}
      >
        {items.map((item) => {
          const title = isBangla
            ? item.titleBn || item.title || (item.titleKey ? t(item.titleKey) : '')
            : item.title || item.titleBn || (item.titleKey ? t(item.titleKey) : '');

          return (
            <PharmacyCategoryCard
              key={item.id}
              item={item}
              title={title}
              isDarkMode={isDarkMode}
              onPress={() => onCategoryPress?.(item.id)}
            />
          );
        })}
      </ScrollView>
    </View>
  );
};
