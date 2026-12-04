import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  View,
  TouchableOpacity,
  ScrollView,
  FlatList,
  Image,
  Modal,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCategory } from '../../context/CategoryContext';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { rootNavigate } from '../../navigation/navigationRef';
import { AppText as Text } from '../common/AppText';
import { useGetRetailCategoriesQuery } from '../../api/rtk/retailApi';
import { useGetFoodCategoriesQuery, useGetFoodPageFeedQuery } from '../../api/rtk/foodApi';
import { useGetGroceryCategoriesQuery } from '../../api/rtk/groceryApi';
import { resolveImageUrl } from '../../api/services/retail.service';

import categoriesData from '../../data/categories.json';

export interface SubCategoryItem {
  id: string;
  name: string;
  nameBN?: string;
  imageUrl?: string;
  badge?: string;
  rawId?: string;
}

export interface MainCategoryConfig {
  id: string;
  labelKey: string;
  title: string;
  subtitle: string;
  color: string;
  subcategories: SubCategoryItem[];
}

export const MAIN_CATEGORIES_DATA: Record<string, MainCategoryConfig> =
  categoriesData as Record<string, MainCategoryConfig>;

const TOP_CATEGORIES_ORDER = ['ecommerce', 'grocery', 'food', 'pharmacy', 'services'];

const CATEGORY_META: Record<
  string,
  {
    icon: keyof typeof Ionicons.glyphMap;
    labelEn: string;
    labelBn: string;
    color: string;
  }
> = {
  ecommerce: {
    icon: 'bag-handle-outline',
    labelEn: 'Ecommerce',
    labelBn: 'ই-কমার্স',
    color: '#2563EB',
  },
  grocery: {
    icon: 'cart-outline',
    labelEn: 'Grocery',
    labelBn: 'গ্রোসারি',
    color: '#059669',
  },
  food: {
    icon: 'restaurant-outline',
    labelEn: 'Food Delivery',
    labelBn: 'ফুড ডেলিভারি',
    color: '#FF6B00',
  },
  pharmacy: {
    icon: 'medical-outline',
    labelEn: 'Pharmacy',
    labelBn: 'ফার্মেসি',
    color: '#009689',
  },
  services: {
    icon: 'construct-outline',
    labelEn: 'Services',
    labelBn: 'সার্ভিসেস',
    color: '#432DD7',
  },
};

interface CategoryBottomSheetModalProps {
  onSelectSubCategory?: (subCat: SubCategoryItem, mainCatId: string) => void;
}

const SubCategoryCard = React.memo<{
  item: SubCategoryItem;
  categoryColor: string;
  categoryKey: string;
  isDarkMode: boolean;
  isBangla: boolean;
  onPress: (item: SubCategoryItem) => void;
}>(({ item, categoryColor, categoryKey, isDarkMode, isBangla, onPress }) => {
  const [imageError, setImageError] = useState(false);
  const rawImage = item.imageUrl ? resolveImageUrl(item.imageUrl) : '';
  const canShowImage = Boolean(rawImage && !imageError);

  const fallbackIconName: keyof typeof Ionicons.glyphMap =
    categoryKey === 'food'
      ? 'fast-food-outline'
      : categoryKey === 'grocery'
      ? 'basket-outline'
      : categoryKey === 'pharmacy'
      ? 'medkit-outline'
      : categoryKey === 'services'
      ? 'construct-outline'
      : 'grid-outline';

  return (
    <TouchableOpacity
      activeOpacity={0.78}
      onPress={() => onPress(item)}
      style={{
        flex: 1,
        maxWidth: '48.5%',
        height: 62,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: isDarkMode ? '#334155' : '#FFFFFF',
        backgroundColor: isDarkMode ? '#1E293B' : '#FFFFFF',
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 8,
        paddingVertical: 5,
        marginBottom: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1.5 },
        shadowOpacity: isDarkMode ? 0.2 : 0.05,
        shadowRadius: 3,
        elevation: 1.5,
      }}
    >
      <View
        style={{
          width: 48,
          height: 48,
          borderRadius: 6,
          overflow: 'hidden',
          backgroundColor: isDarkMode ? '#0F172A' : '#F1F5F9',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {canShowImage ? (
          <Image
            source={{ uri: rawImage }}
            style={{ width: 48, height: 48 }}
            resizeMode="cover"
            onError={() => setImageError(true)}
          />
        ) : (
          <View
            style={{
              width: 48,
              height: 48,
              backgroundColor: `${categoryColor}15`,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons name={fallbackIconName} size={22} color={categoryColor} />
          </View>
        )}
      </View>

      <View
        style={{
          flex: 1,
          paddingLeft: 8,
          paddingRight: 2,
          justifyContent: 'center',
        }}
      >
        <Text
          numberOfLines={2}
          style={{
            fontSize: 12.5,
            fontWeight: '700',
            lineHeight: 16,
            color: isDarkMode ? '#E2E8F0' : '#1E293B',
          }}
        >
          {isBangla && item.nameBN ? item.nameBN : item.name}
        </Text>
      </View>
    </TouchableOpacity>
  );
});

export const CategoryBottomSheetModal: React.FC<CategoryBottomSheetModalProps> = ({
  onSelectSubCategory,
}) => {
  const {
    isCategorySheetOpen,
    closeCategorySheet,
    activeCategory,
    setActiveCategory,
    setActiveSubCategory,
  } = useCategory();
  const { isDarkMode } = useTheme();
  const { isBangla } = useLanguage();
  const insets = useSafeAreaInsets();

  const [selectedCatKey, setSelectedCatKey] = useState<string>(activeCategory || 'ecommerce');

  // Sync selected tab when modal opens
  useEffect(() => {
    if (isCategorySheetOpen) {
      setSelectedCatKey(activeCategory || 'ecommerce');
    }
  }, [isCategorySheetOpen, activeCategory]);

  // Only query when modal is open to avoid unnecessary background work
  const { data: rtkRetailCategories } = useGetRetailCategoriesQuery(undefined, {
    skip: !isCategorySheetOpen,
  });
  const { data: rtkFoodCategories } = useGetFoodCategoriesQuery(undefined, {
    skip: !isCategorySheetOpen,
  });
  const { data: rtkFoodFeed } = useGetFoodPageFeedQuery(undefined, {
    skip: !isCategorySheetOpen,
  });
  const { data: rtkGroceryCategories } = useGetGroceryCategoriesQuery(undefined, {
    skip: !isCategorySheetOpen,
  });

  const currentMeta = CATEGORY_META[selectedCatKey] || CATEGORY_META.ecommerce;

  const subcategories = useMemo<SubCategoryItem[]>(() => {
    if (
      selectedCatKey === 'ecommerce' &&
      rtkRetailCategories?.categories &&
      Array.isArray(rtkRetailCategories.categories) &&
      rtkRetailCategories.categories.length > 0
    ) {
      return rtkRetailCategories.categories.map((cat: any) => ({
        id: String(cat.slug || cat.id || ''),
        name: String(cat.name || cat.titleEn || cat.title || cat.subCategoryName || ''),
        nameBN: cat.nameBn || cat.titleBn || cat.nameBN || undefined,
        imageUrl: cat.imageUrl,
      }));
    }

    if (selectedCatKey === 'food') {
      const feedCats = Array.isArray(rtkFoodFeed?.categories) ? rtkFoodFeed.categories : [];
      const rawFoodCats = Array.isArray(rtkFoodCategories) ? rtkFoodCategories : [];
      const mergedFood = feedCats.length >= rawFoodCats.length ? feedCats : rawFoodCats;
      if (mergedFood.length > 0) {
        return mergedFood.map((cat: any) => ({
          id: String(cat.slug || cat.id || ''),
          rawId: String(cat.id || ''),
          name: String(cat.name || cat.title || ''),
          nameBN: cat.nameBn || cat.titleBn,
          imageUrl: cat.imageUrl || cat.image,
        }));
      }
    }

    if (
      selectedCatKey === 'grocery' &&
      rtkGroceryCategories &&
      Array.isArray(rtkGroceryCategories) &&
      rtkGroceryCategories.length > 0
    ) {
      return rtkGroceryCategories.map((cat: any) => ({
        id: String(cat.slug || cat.id || ''),
        rawId: String(cat.id || ''),
        name: String(cat.name || cat.title || ''),
        nameBN: cat.nameBn || cat.titleBn,
        imageUrl: cat.image || cat.imageUrl || cat.icon,
      }));
    }

    const base = MAIN_CATEGORIES_DATA[selectedCatKey] || MAIN_CATEGORIES_DATA.ecommerce;
    return base?.subcategories || [];
  }, [selectedCatKey, rtkRetailCategories, rtkFoodCategories, rtkFoodFeed, rtkGroceryCategories]);

  const currentCategoryData =
    MAIN_CATEGORIES_DATA[selectedCatKey] || MAIN_CATEGORIES_DATA.ecommerce;

  const handleBrowseAllCategoryProducts = useCallback(() => {
    setActiveCategory(selectedCatKey);
    setActiveSubCategory(null);
    closeCategorySheet();
    try {
      rootNavigate('CategoriesTab');
    } catch (e) {}
  }, [selectedCatKey, setActiveCategory, setActiveSubCategory, closeCategorySheet]);

  const handleSubCatItemPress = useCallback(
    (item: SubCategoryItem) => {
      setActiveCategory(selectedCatKey);
      setActiveSubCategory(item.name);
      if (onSelectSubCategory) {
        onSelectSubCategory(item, selectedCatKey);
      }
      closeCategorySheet();
      try {
        rootNavigate('CategoriesTab');
      } catch (e) {}
    },
    [selectedCatKey, setActiveCategory, setActiveSubCategory, onSelectSubCategory, closeCategorySheet]
  );

  const renderItem = useCallback(
    ({ item }: { item: SubCategoryItem }) => (
      <SubCategoryCard
        item={item}
        categoryColor={currentMeta.color}
        categoryKey={selectedCatKey}
        isDarkMode={isDarkMode}
        isBangla={isBangla}
        onPress={handleSubCatItemPress}
      />
    ),
    [currentMeta.color, selectedCatKey, isDarkMode, isBangla, handleSubCatItemPress]
  );

  if (!isCategorySheetOpen) return null;

  return (
    <Modal
      visible={isCategorySheetOpen}
      animationType="fade"
      statusBarTranslucent
      onRequestClose={closeCategorySheet}
    >
      <View
        style={{
          flex: 1,
          backgroundColor: isDarkMode ? '#0F172A' : '#FFFFFF',
          paddingTop: insets.top + 8,
          paddingBottom: Platform.OS === 'ios' ? insets.bottom : 12,
        }}
      >
        {/* 1. Top Header */}
        <View className="flex-row items-center justify-between px-4 pb-3">
          <View className="flex-row items-center gap-2.5 flex-1 pr-2">
            <View
              style={{ backgroundColor: currentMeta.color }}
              className="w-9 h-9 rounded-2xl items-center justify-center"
            >
              <Ionicons name={currentMeta.icon} size={18} color="#FFFFFF" />
            </View>
            <View className="flex-1">
              <View className="flex-row items-center gap-2">
                <Text
                  numberOfLines={1}
                  className={`text-lg font-black ${
                    isDarkMode ? 'text-slate-50' : 'text-slate-900'
                  }`}
                >
                  {isBangla ? currentMeta.labelBn : currentMeta.labelEn}
                </Text>
                <View
                  style={{ backgroundColor: `${currentMeta.color}18` }}
                  className="px-2 py-0.5 rounded-full"
                >
                  <Text
                    style={{ color: currentMeta.color }}
                    className="text-[11px] font-black"
                  >
                    {subcategories.length}
                  </Text>
                </View>
              </View>
              <Text
                numberOfLines={1}
                className={`text-[11px] font-medium ${
                  isDarkMode ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                {isBangla
                  ? 'আপনার পছন্দের বিভাগ নির্বাচন করুন'
                  : currentCategoryData?.subtitle || 'Select a category to explore products'}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            activeOpacity={0.75}
            onPress={closeCategorySheet}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            className={`w-9 h-9 rounded-full items-center justify-center ${
              isDarkMode ? 'bg-slate-800' : 'bg-slate-100'
            }`}
          >
            <Ionicons
              name="close"
              size={20}
              color={isDarkMode ? '#E2E8F0' : '#475569'}
            />
          </TouchableOpacity>
        </View>

        {/* 2. Top 5 Category Horizontal Pills */}
        <View className="mb-3">
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}
          >
            {TOP_CATEGORIES_ORDER.map((key) => {
              const meta = CATEGORY_META[key];
              if (!meta) return null;
              const isSelected = selectedCatKey === key;

              return (
                <TouchableOpacity
                  key={key}
                  activeOpacity={0.8}
                  onPress={() => setSelectedCatKey(key)}
                  style={{
                    backgroundColor: isSelected
                      ? meta.color
                      : isDarkMode
                      ? '#1E293B'
                      : '#F1F5F9',
                  }}
                  className="flex-row items-center px-3.5 py-2 rounded-full"
                >
                  <Ionicons
                    name={meta.icon}
                    size={15}
                    color={isSelected ? '#FFFFFF' : meta.color}
                    style={{ marginRight: 6 }}
                  />
                  <Text
                    className={`text-xs font-black ${
                      isSelected
                        ? 'text-white'
                        : isDarkMode
                        ? 'text-slate-200'
                        : 'text-slate-700'
                    }`}
                  >
                    {isBangla ? meta.labelBn : meta.labelEn}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* 3. Browse All Banner */}
        <TouchableOpacity
          activeOpacity={0.88}
          onPress={handleBrowseAllCategoryProducts}
          style={{ backgroundColor: currentMeta.color }}
          className="mx-4 mb-4 px-4 py-3 rounded-2xl flex-row items-center justify-between"
        >
          <View className="flex-row items-center gap-2.5 flex-1 mr-2">
            <View className="w-8 h-8 rounded-full bg-white/20 items-center justify-center">
              <Ionicons name="sparkles" size={15} color="#FFFFFF" />
            </View>
            <View className="flex-1">
              <Text className="text-white text-xs sm:text-sm font-black">
                {isBangla
                  ? `সকল ${currentMeta.labelBn} পণ্য দেখুন`
                  : `Browse All ${currentMeta.labelEn} Products`}
              </Text>
              <Text className="text-white/85 text-[10px] font-medium">
                {isBangla
                  ? 'ফিল্টার ও অফার সহ সমস্ত পণ্য ব্রাউজ করুন'
                  : 'Explore all items with filters and deals'}
              </Text>
            </View>
          </View>
          <View className="w-7 h-7 rounded-full bg-white/20 items-center justify-center">
            <Ionicons name="arrow-forward" size={15} color="#FFFFFF" />
          </View>
        </TouchableOpacity>

        {/* 4. Fast Virtualized 2-Column Horizontal Subcategory Grid */}
        <FlatList
          key={`${selectedCatKey}-2col`}
          data={subcategories}
          keyExtractor={(item, index) => `${selectedCatKey}-${item.id || index}`}
          numColumns={2}
          renderItem={renderItem}
          columnWrapperStyle={{ gap: 10, paddingHorizontal: 16 }}
          contentContainerStyle={{ paddingBottom: 24 }}
          showsVerticalScrollIndicator={false}
          initialNumToRender={12}
          maxToRenderPerBatch={12}
          windowSize={5}
          ListEmptyComponent={
            <View className="items-center justify-center py-12">
              <Ionicons
                name="alert-circle-outline"
                size={34}
                color={isDarkMode ? '#475569' : '#94A3B8'}
              />
              <Text
                className={`text-xs font-semibold text-center mt-2 ${
                  isDarkMode ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                {isBangla ? 'কোনো ক্যাটাগরি পাওয়া যায়নি' : 'No categories available'}
              </Text>
            </View>
          }
        />
      </View>
    </Modal>
  );
};
