import React from 'react';
import {
  View,
  TouchableOpacity,
  ImageBackground,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { useCategory } from '../../context/CategoryContext';
import { AppText as Text } from '../common/AppText';

import { mapRetailCategory } from '../../api/services/retail.service';

export interface CategoryCardItem {
  id: string;
  titleKey: string;
  titleEn: string;
  titleBn?: string;
  subCategoryName: string;
  imageUrl: string;
}

interface ShopByCategoryProps {
  categories?: any[];
  title?: string;
}

export const ShopByCategory: React.FC<ShopByCategoryProps> = ({
  categories,
  title,
}) => {
  const navigation = useNavigation<any>();
  const { isDarkMode } = useTheme();
  const { width } = useWindowDimensions();
  const { t, isBangla } = useLanguage();
  const { setActiveCategory, setActiveSubCategory } = useCategory();

  const cardWidth = (width - 48) / 2;

  const displayCategories: CategoryCardItem[] =
    categories && Array.isArray(categories) && categories.length > 0
      ? categories.slice(0, 8).map((c, i) => mapRetailCategory(c, i))
      : [];


  const handleCategoryPress = (subCategoryName?: string) => {
    setActiveCategory('ecommerce');
    setActiveSubCategory(subCategoryName || null);
    try {
      navigation.navigate('CategoriesTab');
    } catch (e) {
      console.log('Navigation error:', e);
    }
  };

  return (
    <View className="mx-4 mb-11">
      {/* Header Row */}
      <View className="flex-row items-start justify-between mb-5">
        <View className="flex-1 pr-3">
          <Text
            className={`text-2xl font-black tracking-tighter mb-1 ${isDarkMode ? 'text-slate-50' : 'text-slate-900'
              }`}
          >
            {title || t('shopByCategoryTitle')}
          </Text>
          <Text
            className={`text-xs font-medium leading-5 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'
              }`}
          >
            {t('shopByCategorySub')}
          </Text>
        </View>

        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => handleCategoryPress()}
          className="flex-row items-center gap-1 cursor-pointer py-1 mt-0.5"
        >
          <Text
            className={`text-xs font-bold ${
              isDarkMode ? 'text-slate-100' : 'text-slate-900'
            }`}
          >
            {t('viewAll')}
          </Text>
          <Ionicons
            name="chevron-forward"
            size={14}
            color={isDarkMode ? '#F1F5F9' : '#0F172A'}
          />
        </TouchableOpacity>
      </View>

      {/* Grid Category Cards or Empty State */}
      {displayCategories.length > 0 ? (
        <View className="flex-row flex-wrap justify-between gap-y-4">
          {displayCategories.map((cat) => (
            <TouchableOpacity
              key={cat.id}
              activeOpacity={0.9}
              onPress={() => handleCategoryPress(cat.subCategoryName)}
              style={{ width: cardWidth, height: 220, borderRadius: 14 }}
              className="overflow-hidden shadow-md cursor-pointer"
            >
              <ImageBackground
                source={cat.imageUrl ? { uri: cat.imageUrl } : undefined}
                style={{ width: '100%', height: '100%' }}
                imageStyle={{ borderRadius: 14, resizeMode: 'cover' }}
                className="w-full h-full justify-end bg-slate-800"
              >
                {/* Bottom Vignette Linear Gradient Shadow */}
                <LinearGradient
                  colors={['transparent', 'rgba(0, 0, 0, 0.4)', 'rgba(0, 0, 0, 0.85)']}
                  locations={[0, 0.35, 1]}
                  style={{
                    paddingLeft: 20,
                    paddingRight: 16,
                    paddingBottom: 20,
                    paddingTop: 48,
                    borderBottomLeftRadius: 12,
                    borderBottomRightRadius: 12,
                  }}
                >
                  <Text className="text-white text-xl font-black mb-1">
                    {isBangla && (cat.titleBn || (t(cat.titleKey) !== cat.titleKey ? t(cat.titleKey) : null))
                      ? cat.titleBn || t(cat.titleKey)
                      : cat.titleEn}
                  </Text>
                  <View className="flex-row items-center gap-1">
                    <Text className="text-orange-500 text-xs font-extrabold tracking-wide">
                      {t('shopCollection')}
                    </Text>
                    <Ionicons name="arrow-forward" size={14} color="#F97316" />
                  </View>
                </LinearGradient>
              </ImageBackground>
            </TouchableOpacity>
          ))}
        </View>
      ) : (
        <View className="py-8 items-center justify-center rounded-2xl border border-dashed border-slate-300 dark:border-slate-800">
          <View className="w-10 h-10 rounded-full bg-blue-500/10 items-center justify-center mb-2">
            <Ionicons name="grid-outline" size={20} color="#2563EB" />
          </View>
          <Text className={`text-xs font-bold text-center ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>
            {isBangla ? 'শীঘ্রই নতুন ক্যাটাগরি যুক্ত করা হবে' : 'New categories dropping soon'}
          </Text>
        </View>
      )}
    </View>
  );
};
