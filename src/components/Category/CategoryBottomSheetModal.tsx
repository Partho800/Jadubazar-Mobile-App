import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import {
  Modal,
  View,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Image,
  StyleSheet,
  TouchableWithoutFeedback,
  Dimensions,
  Platform,
  Animated,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useCategory, CATEGORY_COLORS } from '../../context/CategoryContext';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { rootNavigate } from '../../navigation/navigationRef';
import { AppText as Text } from '../common/AppText';
import { retailService } from '../../api/services/retail.service';
import { foodService } from '../../api/services/food.service';
import { groceryService } from '../../api/services/grocery.service';
import { useGetRetailCategoriesQuery } from '../../api/rtk/retailApi';
import { useGetFoodCategoriesQuery } from '../../api/rtk/foodApi';
import { useGetGroceryCategoriesQuery } from '../../api/rtk/groceryApi';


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

interface CategoryBottomSheetModalProps {
  onSelectSubCategory?: (subCat: SubCategoryItem, mainCatId: string) => void;
}

// Memoized SubCategory Card for snappy render performance
const SubCategoryCard = React.memo<{
  item: SubCategoryItem;
  isDarkMode: boolean;
  isBangla: boolean;
  onPress: (item: SubCategoryItem) => void;
}>(({ item, isDarkMode, isBangla, onPress }) => {
  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={() => onPress(item)}
      style={{ width: '31%' }}
      className={`p-2 rounded-2xl border items-center shadow-xs ${
        isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'
      }`}
    >
      <View
        className={`w-full aspect-square rounded-xl overflow-hidden mb-1.5 items-center justify-center ${
          isDarkMode ? 'bg-slate-900' : 'bg-slate-50'
        }`}
      >
        {item.imageUrl ? (
          <Image
            source={{ uri: item.imageUrl }}
            className="w-full h-full"
            resizeMode="cover"
          />
        ) : null}
      </View>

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
  const { t, isBangla } = useLanguage();

  const [selectedCatKey, setSelectedCatKey] = useState<string>(activeCategory || 'food');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isVisible, setIsVisible] = useState<boolean>(isCategorySheetOpen);
  const [dynamicSubcategories, setDynamicSubcategories] = useState<Record<string, SubCategoryItem[]>>({});
  const [isLoadingSubcats, setIsLoadingSubcats] = useState<boolean>(false);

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
      setIsLoadingSubcats(false);
    }
  }, [rtkRetailCategories, rtkFoodCategories, rtkGroceryCategories]);

  // Fetch dynamic categories from API (Retail, Food & Grocery) fallback
  useEffect(() => {
    let isMounted = true;
    setIsLoadingSubcats(true);

    Promise.allSettled([
      retailService.getCategories(),
      foodService.getCategories(),
      groceryService.getCategories(),
    ])
      .then(([retailRes, foodRes, groceryRes]) => {
        if (!isMounted) return;

        const nextDynamic: Record<string, SubCategoryItem[]> = {};

        if (retailRes.status === 'fulfilled' && retailRes.value.success && Array.isArray(retailRes.value.categories)) {
          nextDynamic.ecommerce = retailRes.value.categories.map((cat: any) => ({
            id: String(cat.slug || cat.id || ''),
            name: String(cat.name || cat.titleEn || cat.title || cat.subCategoryName || ''),
            nameBN: cat.nameBn || cat.titleBn || cat.nameBN || undefined,
            imageUrl: cat.imageUrl,
          }));
        }

        if (foodRes.status === 'fulfilled' && Array.isArray(foodRes.value) && foodRes.value.length > 0) {
          nextDynamic.food = foodRes.value.map((cat: any) => ({
            id: cat.slug || cat.id,
            name: cat.name || cat.title,
            nameBN: cat.nameBn || cat.titleBn,
            imageUrl: cat.imageUrl,
          }));
        }

        if (groceryRes.status === 'fulfilled' && Array.isArray(groceryRes.value) && groceryRes.value.length > 0) {
          nextDynamic.grocery = groceryRes.value.map((cat: any) => ({
            id: String(cat.slug || cat.id || ''),
            rawId: String(cat.id || ''),
            name: String(cat.name || cat.title || ''),
            nameBN: cat.nameBn || cat.titleBn,
            imageUrl: cat.image || cat.imageUrl || cat.icon,
          }));
        }

        setDynamicSubcategories((prev) => ({
          ...prev,
          ...nextDynamic,
        }));
      })
      .catch((err) => {
        console.warn('[CategoryBottomSheetModal] Failed to load categories:', err);
      })
      .finally(() => {
        if (isMounted) setIsLoadingSubcats(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const translateY = useRef(new Animated.Value(screenHeight)).current;
  const backdropOpacity = useRef(new Animated.Value(0)).current;
  const isClosingRef = useRef(false);

  // Sync state and run entrance animation when opening
  useEffect(() => {
    if (isCategorySheetOpen) {
      setIsVisible(true);
      isClosingRef.current = false;
      setSelectedCatKey(activeCategory || 'food');
      setSearchQuery('');

      Animated.parallel([
        Animated.timing(backdropOpacity, {
          toValue: 1,
          duration: 180,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: 0,
          duration: 220,
          useNativeDriver: true,
        }),
      ]).start();
    } else if (isVisible && !isClosingRef.current) {
      handleClose();
    }
  }, [isCategorySheetOpen]);

  const handleClose = useCallback(() => {
    if (isClosingRef.current) return;
    isClosingRef.current = true;

    Animated.parallel([
      Animated.timing(backdropOpacity, {
        toValue: 0,
        duration: 140,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: screenHeight * 0.9,
        duration: 160,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setIsVisible(false);
      isClosingRef.current = false;
      closeCategorySheet();
    });
  }, [closeCategorySheet, backdropOpacity, translateY]);

  const currentCategoryData = useMemo(() => {
    const base = MAIN_CATEGORIES_DATA[selectedCatKey] || MAIN_CATEGORIES_DATA.food;
    const dynamicList = dynamicSubcategories[selectedCatKey];
    return {
      ...base,
      subcategories: dynamicList && dynamicList.length > 0 ? dynamicList : base.subcategories,
    };
  }, [selectedCatKey, dynamicSubcategories]);

  const handleCategoryTabPress = useCallback(
    (catId: string) => {
      setSelectedCatKey(catId);
      setActiveCategory(catId);
      setSearchQuery('');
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
    const q = (searchQuery || '').trim().toLowerCase();
    if (!q) return currentCategoryData.subcategories;
    return currentCategoryData.subcategories.filter((sub) => {
      const nameToMatch = String(isBangla && sub?.nameBN ? `${sub?.name || ''} ${sub?.nameBN}` : (sub?.name || ''));
      return nameToMatch.toLowerCase().includes(q);
    });
  }, [currentCategoryData, searchQuery, isBangla]);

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

  if (!isVisible && !isCategorySheetOpen) return null;

  return (
    <Modal
      visible={isVisible}
      animationType="none"
      transparent={true}
      onRequestClose={handleClose}
      statusBarTranslucent
    >
      <View style={styles.overlay}>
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

        {/* Bottom Sheet Modal Container */}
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
            className="items-center py-2"
          >
            <View
              className={`w-12 h-1.5 rounded-full ${
                isDarkMode ? 'bg-slate-700' : 'bg-slate-300'
              }`}
            />
          </TouchableOpacity>

          {/* Header: Title, Count Badge, Subtitle & Fast Close Button */}
          <View className="flex-row items-start justify-between px-5 mt-1 mb-2">
            <View className="flex-1 mr-3">
              <View className="flex-row items-center gap-2">
                <Text
                  numberOfLines={1}
                  className={`text-lg font-black ${
                    isDarkMode ? 'text-slate-50' : 'text-slate-900'
                  }`}
                >
                  {t(currentCategoryData.labelKey)} {isBangla ? 'ক্যাটাগরিসমূহ' : 'Categories'}
                </Text>
                <View
                  className={`px-2 py-0.5 rounded-full ${
                    isDarkMode ? 'bg-slate-800' : 'bg-slate-100'
                  }`}
                >
                  <Text
                    className={`text-xs font-bold ${
                      isDarkMode ? 'text-slate-400' : 'text-slate-600'
                    }`}
                  >
                    {currentCategoryData.subcategories.length}
                  </Text>
                </View>
              </View>
              <Text
                numberOfLines={1}
                className={`text-xs font-medium mt-0.5 ${
                  isDarkMode ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                {isBangla ? 'আপনার পছন্দের বিভাগ থেকে কেনাকাটা করুন' : currentCategoryData.subtitle}
              </Text>
            </View>

            {/* Instant Responsive Close Button */}
            <TouchableOpacity
              activeOpacity={0.5}
              onPress={handleClose}
              hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
              className={`w-9 h-9 rounded-full items-center justify-center ${
                isDarkMode ? 'bg-slate-800' : 'bg-slate-100'
              }`}
            >
              <Ionicons
                name="close"
                size={22}
                color={isDarkMode ? '#94A3B8' : '#475569'}
              />
            </TouchableOpacity>
          </View>

          {/* Top 5 Category Horizontal Selector Pills */}
          <View className="mb-2">
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}
            >
              {TOP_CATEGORIES_ORDER.map((key) => {
                const cat = MAIN_CATEGORIES_DATA[key];
                if (!cat) return null;
                const isSelected = selectedCatKey === key;
                const activeColor = CATEGORY_COLORS[key] || cat.color;

                return (
                  <TouchableOpacity
                    key={key}
                    activeOpacity={0.8}
                    onPress={() => handleCategoryTabPress(key)}
                    style={
                      isSelected
                        ? { backgroundColor: activeColor, borderColor: activeColor }
                        : undefined
                    }
                    className={`px-4 py-2 rounded-full border ${
                      isSelected
                        ? ''
                        : isDarkMode
                        ? 'bg-slate-800 border-slate-700'
                        : 'bg-white border-slate-200'
                    }`}
                  >
                    <Text
                      className={`text-xs font-extrabold ${
                        isSelected
                          ? 'text-white'
                          : isDarkMode
                          ? 'text-slate-200'
                          : 'text-slate-700'
                      }`}
                    >
                      {t(cat.labelKey)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          {/* Search Bar Input */}
          <View className="px-5 mb-3">
            <View
              className={`flex-row items-center px-3.5 h-11 rounded-2xl border ${
                isDarkMode
                  ? 'bg-slate-800 border-slate-700'
                  : 'bg-slate-50 border-slate-200'
              }`}
            >
              <Ionicons
                name="search-outline"
                size={18}
                color={isDarkMode ? '#64748B' : '#94A3B8'}
                className="mr-2"
              />
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder={
                  isBangla
                    ? `${t(currentCategoryData.labelKey)} ক্যাটাগরি খুঁজুন...`
                    : `Search ${currentCategoryData.title} categories...`
                }
                placeholderTextColor={isDarkMode ? '#64748B' : '#94A3B8'}
                className={`flex-1 text-xs font-semibold ${
                  isDarkMode ? 'text-slate-100' : 'text-slate-900'
                }`}
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity
                  onPress={() => setSearchQuery('')}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <Ionicons
                    name="close-circle"
                    size={18}
                    color={isDarkMode ? '#64748B' : '#94A3B8'}
                  />
                </TouchableOpacity>
              )}
            </View>
          </View>

          {/* Browse All Products Banner */}
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handleBrowseAllCategoryProducts}
            style={{
              backgroundColor: CATEGORY_COLORS[selectedCatKey] || '#2563EB',
            }}
            className="mx-5 mb-3 p-3.5 rounded-2xl flex-row items-center justify-between shadow-md"
          >
            <View className="flex-1 mr-2">
              <Text className="text-white text-xs sm:text-sm font-black">
                {isBangla
                  ? `সমস্ত ${t(currentCategoryData.labelKey)} পণ্য দেখুন`
                  : `Browse All ${currentCategoryData.title} Products`}
              </Text>
              <Text className="text-white/80 text-[11px] font-medium mt-0.5">
                {isBangla ? 'ক্যাটালগ শপে সব প্রোডাক্ট দেখুন' : 'Explore full catalog with filters & deals'}
              </Text>
            </View>
            <View className="w-8 h-8 rounded-full bg-white/20 items-center justify-center">
              <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
            </View>
          </TouchableOpacity>

          {/* Sub-categories 3-Column Grid */}
          <ScrollView
            className="flex-1 px-5"
            contentContainerStyle={{ paddingBottom: 24 }}
            showsVerticalScrollIndicator={true}
          >
            {isLoadingSubcats && filteredSubcategories.length === 0 ? (
              <View className="items-center justify-center py-12">
                <ActivityIndicator
                  size="small"
                  color={CATEGORY_COLORS[selectedCatKey] || '#2563EB'}
                />
                <Text
                  className={`text-xs font-semibold text-center mt-3 ${
                    isDarkMode ? 'text-slate-400' : 'text-slate-500'
                  }`}
                >
                  {isBangla ? 'ক্যাটাগরি লোড হচ্ছে...' : 'Loading categories...'}
                </Text>
              </View>
            ) : filteredSubcategories.length === 0 ? (
              <View className="items-center justify-center py-10">
                <Ionicons
                  name="search-outline"
                  size={36}
                  color={isDarkMode ? '#475569' : '#94A3B8'}
                />
                <Text
                  className={`text-xs font-semibold text-center mt-2 ${
                    isDarkMode ? 'text-slate-400' : 'text-slate-500'
                  }`}
                >
                  {isBangla
                    ? `"${searchQuery}" মিলযুক্ত কোনো ক্যাটাগরি পাওয়া যায়নি`
                    : `No categories found matching "${searchQuery}"`}
                </Text>
              </View>
            ) : (
              <View className="flex-row flex-wrap gap-2.5 justify-between">
                {filteredSubcategories.map((sub) => (
                  <SubCategoryCard
                    key={sub.id}
                    item={sub}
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
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    height: screenHeight * 0.88,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: 4,
    paddingBottom: Platform.OS === 'ios' ? 36 : 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 20,
    overflow: 'hidden',
  },
});
