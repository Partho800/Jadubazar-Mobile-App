import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import {
  View,
  TouchableOpacity,
  ScrollView,
  Image,
  StyleSheet,
  TouchableWithoutFeedback,
  Dimensions,
  Platform,
  Animated,
  BackHandler,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useCategory, CATEGORY_COLORS } from '../../context/CategoryContext';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { rootNavigate } from '../../navigation/navigationRef';
import { AppText as Text } from '../common/AppText';
import { useGetRetailCategoriesQuery } from '../../api/rtk/retailApi';
import { useGetFoodCategoriesQuery } from '../../api/rtk/foodApi';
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

export const MAIN_CATEGORIES_DATA: Record<string, MainCategoryConfig> = categoriesData as Record<string, MainCategoryConfig>;

const TOP_CATEGORIES_ORDER = ['food', 'grocery', 'ecommerce', 'pharmacy', 'services'];
const screenHeight = Dimensions.get('window').height;

const CATEGORY_META: Record<
  string,
  {
    icon: keyof typeof Ionicons.glyphMap;
    labelEn: string;
    labelBn: string;
    color: string;
  }
> = {
  food: {
    icon: 'restaurant-outline',
    labelEn: 'Food Delivery',
    labelBn: 'ফুড ডেলিভারি',
    color: '#FF6B00',
  },
  grocery: {
    icon: 'cart-outline',
    labelEn: 'Grocery',
    labelBn: 'গ্রোসারি',
    color: '#059669',
  },
  ecommerce: {
    icon: 'bag-handle-outline',
    labelEn: 'Ecommerce',
    labelBn: 'ই-কমার্স',
    color: '#2563EB',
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

// Memoized SubCategory Card with smooth image & category-colored icon fallback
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

  const fallbackIconName: keyof typeof Ionicons.glyphMap = useMemo(() => {
    switch (categoryKey) {
      case 'food':
        return 'fast-food-outline';
      case 'grocery':
        return 'basket-outline';
      case 'pharmacy':
        return 'medkit-outline';
      case 'services':
        return 'construct-outline';
      default:
        return 'grid-outline';
    }
  }, [categoryKey]);

  return (
    <TouchableOpacity
      activeOpacity={0.75}
      onPress={() => onPress(item)}
      style={{ width: '31%' }}
      className={`p-2 rounded-2xl border items-center ${
        isDarkMode
          ? 'bg-slate-800/90 border-slate-700/80 shadow-sm'
          : 'bg-white border-slate-100 shadow-sm shadow-slate-200/60'
      }`}
    >
      {/* Image / Icon Container */}
      <View
        className={`w-full aspect-square rounded-xl overflow-hidden mb-1.5 items-center justify-center ${
          isDarkMode ? 'bg-slate-900' : 'bg-slate-50'
        }`}
      >
        {canShowImage ? (
          <Image
            source={{ uri: rawImage }}
            style={{ width: '100%', height: '100%' }}
            resizeMode="cover"
            onError={() => setImageError(true)}
          />
        ) : (
          <View
            style={{ backgroundColor: `${categoryColor}15` }}
            className="w-full h-full items-center justify-center rounded-xl"
          >
            <Ionicons name={fallbackIconName} size={26} color={categoryColor} />
          </View>
        )}
      </View>

      {/* Subcategory Name */}
      <View className="w-full items-center justify-center px-0.5">
        <Text
          numberOfLines={2}
          className={`text-[11px] font-bold text-center leading-tight ${
            isDarkMode ? 'text-slate-200' : 'text-slate-800'
          }`}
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

  const [selectedCatKey, setSelectedCatKey] = useState<string>(activeCategory || 'food');
  const [isRendered, setIsRendered] = useState<boolean>(isCategorySheetOpen);
  const [dynamicSubcategories, setDynamicSubcategories] = useState<Record<string, SubCategoryItem[]>>({});

  const { data: rtkRetailCategories } = useGetRetailCategoriesQuery();
  const { data: rtkFoodCategories } = useGetFoodCategoriesQuery();
  const { data: rtkGroceryCategories } = useGetGroceryCategoriesQuery();

  // Sync RTK query categories when available
  useEffect(() => {
    const nextDynamic: Record<string, SubCategoryItem[]> = {};

    if (rtkRetailCategories?.categories && Array.isArray(rtkRetailCategories.categories)) {
      nextDynamic.ecommerce = rtkRetailCategories.categories.map((cat: any) => ({
        id: String(cat.slug || cat.id || ''),
        name: String(cat.name || cat.titleEn || cat.title || cat.subCategoryName || ''),
        nameBN: cat.nameBn || cat.titleBn || cat.nameBN || undefined,
        imageUrl: cat.imageUrl,
      }));
    }

    if (rtkFoodCategories && Array.isArray(rtkFoodCategories) && rtkFoodCategories.length > 0) {
      nextDynamic.food = rtkFoodCategories.map((cat: any) => ({
        id: cat.slug || cat.id,
        name: cat.name || cat.title,
        nameBN: cat.nameBn || cat.titleBn,
        imageUrl: cat.imageUrl,
      }));
    }

    if (rtkGroceryCategories && Array.isArray(rtkGroceryCategories) && rtkGroceryCategories.length > 0) {
      nextDynamic.grocery = rtkGroceryCategories.map((cat: any) => ({
        id: String(cat.slug || cat.id || ''),
        rawId: String(cat.id || ''),
        name: String(cat.name || cat.title || ''),
        nameBN: cat.nameBn || cat.titleBn,
        imageUrl: cat.image || cat.imageUrl || cat.icon,
      }));
    }

    if (Object.keys(nextDynamic).length > 0) {
      setDynamicSubcategories((prev) => ({
        ...prev,
        ...nextDynamic,
      }));
    }
  }, [rtkRetailCategories, rtkFoodCategories, rtkGroceryCategories]);

  const translateY = useRef(new Animated.Value(screenHeight)).current;
  const backdropOpacity = useRef(new Animated.Value(0)).current;
  const isClosingRef = useRef(false);

  // Sync state and run entrance animation instantly when opening
  useEffect(() => {
    if (isCategorySheetOpen) {
      setIsRendered(true);
      isClosingRef.current = false;
      setSelectedCatKey(activeCategory || 'food');

      translateY.setValue(screenHeight);
      backdropOpacity.setValue(0);

      Animated.parallel([
        Animated.timing(backdropOpacity, {
          toValue: 1,
          duration: 160,
          useNativeDriver: true,
        }),
        Animated.spring(translateY, {
          toValue: 0,
          damping: 28,
          stiffness: 280,
          mass: 0.8,
          useNativeDriver: true,
        }),
      ]).start();
    } else if (isRendered && !isClosingRef.current) {
      handleClose();
    }
  }, [isCategorySheetOpen]);

  const handleClose = useCallback(() => {
    if (isClosingRef.current) return;
    isClosingRef.current = true;

    Animated.parallel([
      Animated.timing(backdropOpacity, {
        toValue: 0,
        duration: 130,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: screenHeight,
        duration: 160,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setIsRendered(false);
      isClosingRef.current = false;
      closeCategorySheet();
    });
  }, [closeCategorySheet, backdropOpacity, translateY]);

  // Handle Android hardware back press to dismiss smoothly
  useEffect(() => {
    if (!isCategorySheetOpen && !isRendered) return;
    const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
      handleClose();
      return true;
    });
    return () => backHandler.remove();
  }, [isCategorySheetOpen, isRendered, handleClose]);

  const currentCategoryData = useMemo(() => {
    const base = MAIN_CATEGORIES_DATA[selectedCatKey] || MAIN_CATEGORIES_DATA.food;
    const dynamicList = dynamicSubcategories[selectedCatKey];
    return {
      ...base,
      subcategories: dynamicList && dynamicList.length > 0 ? dynamicList : base.subcategories,
    };
  }, [selectedCatKey, dynamicSubcategories]);

  const currentMeta = CATEGORY_META[selectedCatKey] || CATEGORY_META.food;

  const handleCategoryTabPress = useCallback(
    (catId: string) => {
      setSelectedCatKey(catId);
      setActiveCategory(catId);
    },
    [setActiveCategory]
  );

  const handleBrowseAllCategoryProducts = useCallback(() => {
    setActiveCategory(selectedCatKey);
    setActiveSubCategory(null);
    handleClose();
    setTimeout(() => {
      try {
        rootNavigate('CategoriesTab');
      } catch (e) {
        console.log('Navigation error:', e);
      }
    }, 50);
  }, [selectedCatKey, setActiveCategory, setActiveSubCategory, handleClose]);

  const filteredSubcategories = useMemo(() => {
    return currentCategoryData.subcategories || [];
  }, [currentCategoryData]);

  const handleSubCatItemPress = useCallback(
    (item: SubCategoryItem) => {
      setActiveCategory(selectedCatKey);
      setActiveSubCategory(item.name);
      if (onSelectSubCategory) {
        onSelectSubCategory(item, selectedCatKey);
      }
      handleClose();
      setTimeout(() => {
        try {
          rootNavigate('CategoriesTab');
        } catch (e) {
          console.log('Navigation error:', e);
        }
      }, 50);
    },
    [selectedCatKey, setActiveCategory, setActiveSubCategory, onSelectSubCategory, handleClose]
  );

  if (!isCategorySheetOpen && !isRendered) return null;

  return (
    <View style={styles.overlay} pointerEvents="box-none">
      {/* Backdrop Tap Area to Dismiss */}
      <TouchableWithoutFeedback onPress={handleClose}>
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor: 'rgba(0, 0, 0, 0.55)',
              opacity: backdropOpacity,
            },
          ]}
        />
      </TouchableWithoutFeedback>

      {/* Bottom Sheet Container */}
      <Animated.View
        style={[
          styles.sheetContainer,
          {
            backgroundColor: isDarkMode ? '#0F172A' : '#FFFFFF',
            transform: [{ translateY }],
          },
        ]}
      >
        {/* Top Handle / Drag Bar */}
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={handleClose}
          hitSlop={{ top: 10, bottom: 10, left: 40, right: 40 }}
          className="items-center pt-2.5 pb-2"
        >
          <View
            className={`w-12 h-1.5 rounded-full ${
              isDarkMode ? 'bg-slate-700' : 'bg-slate-300'
            }`}
          />
        </TouchableOpacity>

        {/* Header: Title, Category Icon Tag & Close Button */}
        <View className="flex-row items-center justify-between px-5 mb-3">
          <View className="flex-1 mr-3 flex-row items-center gap-2.5">
            <View
              style={{ backgroundColor: currentMeta.color }}
              className="w-8 h-8 rounded-full items-center justify-center shadow-xs"
            >
              <Ionicons name={currentMeta.icon} size={16} color="#FFFFFF" />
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
                  style={{ backgroundColor: `${currentMeta.color}20` }}
                  className="px-2 py-0.5 rounded-full"
                >
                  <Text
                    style={{ color: currentMeta.color }}
                    className="text-[11px] font-black"
                  >
                    {filteredSubcategories.length}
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
                  : currentCategoryData.subtitle || 'Select a category to explore products'}
              </Text>
            </View>
          </View>

          {/* Close Button */}
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={handleClose}
            hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
            className={`w-8 h-8 rounded-full items-center justify-center ${
              isDarkMode ? 'bg-slate-800 border border-slate-700' : 'bg-slate-100 border border-slate-200'
            }`}
          >
            <Ionicons
              name="close"
              size={18}
              color={isDarkMode ? '#94A3B8' : '#64748B'}
            />
          </TouchableOpacity>
        </View>

        {/* Top 5 Category Horizontal Selector Pills */}
        <View className="mb-3">
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 18, gap: 8 }}
          >
            {TOP_CATEGORIES_ORDER.map((key) => {
              const meta = CATEGORY_META[key];
              if (!meta) return null;
              const isSelected = selectedCatKey === key;
              const activeColor = meta.color;

              return (
                <TouchableOpacity
                  key={key}
                  activeOpacity={0.8}
                  onPress={() => handleCategoryTabPress(key)}
                  style={[
                    isSelected && {
                      backgroundColor: activeColor,
                      borderColor: activeColor,
                      shadowColor: activeColor,
                      shadowOffset: { width: 0, height: 4 },
                      shadowOpacity: 0.35,
                      shadowRadius: 6,
                      elevation: 6,
                    },
                  ]}
                  className={`flex-row items-center px-3.5 py-2 rounded-full border ${
                    isSelected
                      ? ''
                      : isDarkMode
                      ? 'bg-slate-800/80 border-slate-700'
                      : 'bg-slate-100 border-slate-200'
                  }`}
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

        {/* Browse All Products Banner */}
        <TouchableOpacity
          activeOpacity={0.88}
          onPress={handleBrowseAllCategoryProducts}
          style={{
            backgroundColor: currentMeta.color,
            shadowColor: currentMeta.color,
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.3,
            shadowRadius: 8,
            elevation: 6,
          }}
          className="mx-5 mb-3 px-4 py-2.5 rounded-2xl flex-row items-center justify-between"
        >
          <View className="flex-row items-center gap-2.5 flex-1 mr-2">
            <View className="w-7 h-7 rounded-full bg-white/20 items-center justify-center">
              <Ionicons name="sparkles" size={14} color="#FFFFFF" />
            </View>
            <View className="flex-1">
              <Text className="text-white text-xs sm:text-sm font-black">
                {isBangla
                  ? `সকল ${currentMeta.labelBn} পণ্য দেখুন`
                  : `Browse All ${currentMeta.labelEn} Products`}
              </Text>
              <Text className="text-white/80 text-[10px] font-medium">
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

        {/* Sub-categories 3-Column Grid */}
        <ScrollView
          className="flex-1 px-5"
          contentContainerStyle={{ paddingBottom: 28 }}
          showsVerticalScrollIndicator={true}
        >
          {filteredSubcategories.length === 0 ? (
            <View className="items-center justify-center py-10">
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
                {isBangla
                  ? 'কোনো ক্যাটাগরি পাওয়া যায়নি'
                  : 'No categories available'}
              </Text>
            </View>
          ) : (
            <View className="flex-row flex-wrap gap-2.5 justify-between">
              {filteredSubcategories.map((sub) => (
                <SubCategoryCard
                  key={sub.id}
                  item={sub}
                  categoryColor={currentMeta.color}
                  categoryKey={selectedCatKey}
                  isDarkMode={isDarkMode}
                  isBangla={isBangla}
                  onPress={handleSubCatItemPress}
                />
              ))}
            </View>
          )}
        </ScrollView>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 99990,
    elevation: 25,
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    height: screenHeight * 0.82,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingTop: 4,
    paddingBottom: Platform.OS === 'ios' ? 34 : 16,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 32,
    overflow: 'hidden',
    zIndex: 99991,
  },
});
