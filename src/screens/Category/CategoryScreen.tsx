import React, { useState, useRef, useMemo, useEffect } from 'react';
import {
  View,
  TouchableOpacity,
  ScrollView,
  Image,
  SafeAreaView,
  Modal,
  TouchableWithoutFeedback,
  useWindowDimensions,
  PanResponder,
  ActivityIndicator,
  NativeSyntheticEvent,
  NativeScrollEvent,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRoute, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../context/ThemeContext';
import { useCategory } from '../../context/CategoryContext';
import { useLanguage } from '../../context/LanguageContext';
import { MAIN_CATEGORIES_DATA, SubCategoryItem } from '../../components/Category/CategoryBottomSheetModal';
import { HomeStyleHeader } from '../../components/common/Header/HomeStyleHeader';
import { HeaderLogo } from '../../components/common/Header/HeaderLogo';
import {
  EcommerceStickyCategoryBar,
  STICKY_CATEGORY_BAR_HEIGHT,
} from '../../components/Ecommerce/EcommerceStickyCategoryBar';
import { useMenuDrawer } from '../../context/MenuDrawerContext';
import { rootNavigate } from '../../navigation/navigationRef';
import { CategoryScreenSkeleton } from '../../components/common/Skeleton';
import { AppText as Text } from '../../components/common/AppText';
import { useCartQuantities } from '../../hooks/useCartQuantities';
import { CardCartStepper } from '../../components/common/CardCartStepper';
import { cartStore } from '../../store/cartStore';
import { useProduct } from '../../context/ProductContext';
import { useFlyToCart } from '../../context/FlyToCartContext';
import { useWishlist } from '../../hooks/useWishlist';
import { ProductDetailView } from '../../components/product/ProductDetailView';
import { retailService, resolveImageUrl } from '../../api/services/retail.service';
import { foodService } from '../../api/services/food.service';
import { groceryService } from '../../api/services/grocery.service';
import { pharmacyService } from '../../api/services/pharmacy.service';
import { groceryData, pharmacyData } from '../../data/productsData';
import { useGetRetailCategoriesQuery, useGetRetailProductsQuery } from '../../api/rtk/retailApi';
import { useGetFoodCategoriesQuery, useGetFoodDishesQuery, useGetFoodPageFeedQuery } from '../../api/rtk/foodApi';
import { useGetGroceryCategoriesQuery, useGetGroceryProductsQuery } from '../../api/rtk/groceryApi';
import { useGetPharmacyProductsQuery } from '../../api/rtk/pharmacyApi';
import { useGetServicesHomeQuery, useGetServicesCatalogQuery } from '../../api/rtk/servicesApi';
import { useService } from '../../context/ServiceContext';
import { formatAmount } from '../../utils/formatPrice';

// Helper to extract product image purely from API response object (No hardcoded image links)
export const extractProductImage = (p: any): string => {
  if (!p) return '';
  const raw =
    p?.imageUrl ||
    p?.featuredImage ||
    (typeof p?.image === 'string' ? p.image : '') ||
    p?.thumbnail ||
    p?.coverImage ||
    p?.productImage ||
    p?.productImageUrl ||
    (Array.isArray(p?.images) && p.images.length > 0
      ? typeof p.images[0] === 'string'
        ? p.images[0]
        : p.images[0]?.url || p.images[0]?.uri || p.images[0]?.image || ''
      : '') ||
    p?.img ||
    p?.photo ||
    p?.picture ||
    '';

  return resolveImageUrl(raw) || '';
};

const CategoryCardStepper: React.FC<{
  prodId: string;
  accentColor: string;
  onAdd: (e?: any) => void;
  outOfStock?: boolean;
}> = ({ prodId, accentColor, onAdd, outOfStock = false }) => {
  const { getQty, decrement } = useCartQuantities();
  return (
    <CardCartStepper
      quantity={getQty(prodId)}
      accentColor={accentColor}
      onAdd={onAdd}
      onDecrement={() => decrement(prodId)}
      outOfStock={outOfStock}
    />
  );
};

// Memoized Product Card: Pure API Image + clean icon placeholder (Zero hardcoded image URLs)
const CategoryProductCard: React.FC<{
  prod: CatalogProductItem;
  isDarkMode: boolean;
  activeCategoryColor: string;
  isFaved: boolean;
  viewMode?: 'grid' | 'list';
  onPress: () => void;
  onToggleWishlist: () => void;
  onAddToCart: (e?: any) => void;
}> = React.memo(({
  prod,
  isDarkMode,
  activeCategoryColor,
  isFaved,
  viewMode = 'grid',
  onPress,
  onToggleWishlist,
  onAddToCart,
}) => {
  const [hasImageError, setHasImageError] = useState(false);
  const imageUri = prod.imageUrl && typeof prod.imageUrl === 'string' ? prod.imageUrl.trim() : '';
  const canShowImage = Boolean(imageUri && !hasImageError);

  if (viewMode === 'list') {
    return (
      <TouchableOpacity
        activeOpacity={0.88}
        onPress={onPress}
        className={`w-full rounded-2xl border p-2.5 flex-row gap-3 shadow-sm ${
          isDarkMode
            ? 'bg-slate-900 border-slate-800'
            : 'bg-white border-slate-100 shadow-slate-200/40'
        }`}
      >
        <View className="w-24 h-24 rounded-xl bg-slate-100 dark:bg-slate-950 relative items-center justify-center overflow-hidden shrink-0">
          {prod.discountBadge ? (
            <View className="absolute top-0 left-1.5 z-10 bg-red-600 px-1.5 py-0.5 rounded-b-md">
              <Text className="text-white text-[9px] font-black uppercase">
                {prod.discountBadge}
              </Text>
            </View>
          ) : null}
          {canShowImage ? (
            <Image
              source={{ uri: imageUri }}
              style={{ width: '100%', height: '100%' }}
              resizeMode="cover"
              onError={() => setHasImageError(true)}
            />
          ) : (
            <Ionicons name="cube-outline" size={26} color="#94A3B8" />
          )}
        </View>

        <View className="flex-1 min-w-0 justify-between py-0.5">
          <View className="flex-row items-start justify-between gap-2">
            <View className="flex-1 min-w-0">
              <Text numberOfLines={1} className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                {prod.brand}
              </Text>
              <Text
                numberOfLines={2}
                className={`text-xs sm:text-sm font-extrabold leading-snug mt-0.5 ${
                  isDarkMode ? 'text-slate-100' : 'text-slate-900'
                }`}
              >
                {prod.title}
              </Text>
            </View>

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={(e) => {
                e?.stopPropagation?.();
                onToggleWishlist();
              }}
              className={`w-7 h-7 rounded-full items-center justify-center border ${
                isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <Ionicons
                name={isFaved ? 'heart' : 'heart-outline'}
                size={15}
                color={isFaved ? '#EF4444' : isDarkMode ? '#F8FAFC' : '#334155'}
              />
            </TouchableOpacity>
          </View>

          <View className="flex-row items-center justify-between mt-1.5">
            <View>
              <View className="flex-row items-center gap-1.5">
                <Text
                  className={`text-sm sm:text-base font-black ${
                    isDarkMode ? 'text-slate-50' : 'text-slate-900'
                  }`}
                >
                  ৳{formatAmount(prod.price)}
                </Text>
                {prod.originalPrice > prod.price ? (
                  <Text className="text-[10px] font-bold text-slate-400 line-through">
                    ৳{formatAmount(prod.originalPrice)}
                  </Text>
                ) : null}
              </View>
              <View className="flex-row items-center gap-1 mt-0.5">
                <Ionicons name="star" size={11} color="#EAB308" />
                <Text className={`text-[11px] font-black ${isDarkMode ? 'text-slate-200' : 'text-slate-800'}`}>
                  {prod.rating}
                </Text>
                <Text className="text-[10px] font-medium text-slate-400">
                  ({prod.reviewsCount})
                </Text>
              </View>
            </View>

            <CategoryCardStepper
              prodId={prod.id}
              accentColor={activeCategoryColor}
              onAdd={onAddToCart}
              outOfStock={!prod.inStock}
            />
          </View>
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <View
      className={`w-[48.5%] rounded-2xl border overflow-hidden shadow-sm justify-between ${
        isDarkMode
          ? 'bg-slate-900 border-slate-800'
          : 'bg-white border-slate-100 shadow-slate-200/40'
      }`}
    >
      <TouchableOpacity activeOpacity={0.88} onPress={onPress}>
        {/* Product Image Area */}
        <View className="w-full h-44 sm:h-52 bg-slate-100 dark:bg-slate-950 relative items-center justify-center overflow-hidden">
          {/* Top-Left Discount Ribbon Badge */}
          {prod.discountBadge ? (
            <View className="absolute top-0 left-2.5 z-10 bg-red-600 px-2 py-1 rounded-b-lg shadow-sm">
              <Text className="text-white text-[10px] font-black uppercase tracking-wide">
                {prod.discountBadge}
              </Text>
            </View>
          ) : null}

          {/* Top-Right Wishlist Heart Button */}
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={onToggleWishlist}
            className={`absolute top-2.5 right-2.5 w-7 h-7 sm:w-8 sm:h-8 rounded-full items-center justify-center z-10 shadow-sm border ${
              isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-100'
            }`}
          >
            <Ionicons
              name={isFaved ? 'heart' : 'heart-outline'}
              size={16}
              color={isFaved ? '#EF4444' : isDarkMode ? '#F8FAFC' : '#334155'}
            />
          </TouchableOpacity>

          {/* Pure API Image with explicit layout dimensions */}
          {canShowImage ? (
            <Image
              source={{ uri: imageUri }}
              style={{ width: '100%', height: '100%' }}
              className="w-full h-full"
              resizeMode="cover"
              onError={() => setHasImageError(true)}
            />
          ) : (
            <View className="w-full h-full items-center justify-center bg-slate-100 dark:bg-slate-900">
              <Ionicons
                name="cube-outline"
                size={38}
                color={isDarkMode ? '#475569' : '#94A3B8'}
              />
            </View>
          )}

          {/* Bottom-Right Spec Badge */}
          {prod.specBadge ? (
            <View className="absolute bottom-2 right-2 bg-slate-900/85 dark:bg-slate-800/90 px-2.5 py-0.5 rounded-full flex-row items-center gap-1 z-10">
              <Text className="text-white text-[9px] font-black tracking-wider uppercase">
                {prod.specBadge}
              </Text>
              <Ionicons name="chevron-down" size={9} color="#FFFFFF" />
            </View>
          ) : null}
        </View>

        {/* Product Details Area */}
        <View className="p-3.5 pb-0">
          {/* Brand Name */}
          <Text className="text-[10px] font-black uppercase tracking-wider text-slate-400 mb-0.5">
            {prod.brand}
          </Text>

          {/* Title */}
          <Text
            numberOfLines={2}
            className={`text-xs sm:text-sm font-extrabold leading-snug mb-1.5 min-h-[32px] ${
              isDarkMode ? 'text-slate-100' : 'text-slate-900'
            }`}
          >
            {prod.title}
          </Text>

          {/* Rating Row */}
          <View className="flex-row items-center gap-1 mb-2">
            <Ionicons name="star" size={13} color="#EAB308" />
            <Text
              className={`text-xs font-black ${
                isDarkMode ? 'text-slate-100' : 'text-slate-900'
              }`}
            >
              {prod.rating}
            </Text>
            <Text className="text-[10px] font-medium text-slate-400">
              ({prod.reviewsCount})
            </Text>
          </View>
        </View>
      </TouchableOpacity>

      {/* Price & Add Button Row */}
      <View className="p-3.5 pt-0 flex-row items-center justify-between pt-1 border-t border-slate-100 dark:border-slate-800/80">
        <View>
          {prod.originalPrice > prod.price ? (
            <Text className="text-[10px] font-bold text-slate-400 line-through">
              ৳{formatAmount(prod.originalPrice)}
            </Text>
          ) : null}
          <Text
            className={`text-sm sm:text-base font-black ${
              isDarkMode ? 'text-slate-50' : 'text-slate-900'
            }`}
          >
            ৳{formatAmount(prod.price)}
          </Text>
        </View>

        {/* Add Button / Cart Stepper (- qty +) */}
        <CategoryCardStepper
          prodId={prod.id}
          accentColor={activeCategoryColor}
          onAdd={onAddToCart}
          outOfStock={!prod.inStock}
        />
      </View>
    </View>
  );
});

export interface CatalogProductItem {
  id: string;
  brand: string;
  title: string;
  categoryKey: string; // 'ecommerce' | 'grocery' | 'food' | 'pharmacy' | 'services'
  subCategoryId?: string;
  subCategoryName?: string;
  subCategoryRawId?: string;
  discountBadge?: string;
  originalPrice: number;
  price: number;
  rating: number;
  reviewsCount: number;
  specBadge?: string;
  imageUrl: string;
  inStock: boolean;
  prescriptionRequired?: boolean;
}

type SortOption = 'popularity' | 'price_low' | 'price_high' | 'rating' | 'newest';

export const CategoryScreen: React.FC = () => {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const isOnlyProductsMode = Boolean(route?.params?.onlyProducts);
  const { isDarkMode } = useTheme();
  const { openMenuDrawer } = useMenuDrawer();
  const { selectedProduct, openProductDetails, closeProductDetails } = useProduct();
  const { openServiceDetails } = useService();
  const { triggerFlyToCart } = useFlyToCart();
  const {
    activeCategory,
    setActiveCategory,
    activeSubCategory,
    setActiveSubCategory,
    activeCategoryColor,
    openCategorySheet,
  } = useCategory();
  const { t, isBangla } = useLanguage();
  const { width } = useWindowDimensions();

  const isFoodCategory = activeCategory === 'food';
  const isGroceryCategory = activeCategory === 'grocery';
  const isPharmacyCategory = activeCategory === 'pharmacy';
  const isServicesCategory = activeCategory === 'services';
  const isRetailCategory = !isFoodCategory && !isGroceryCategory && !isPharmacyCategory && !isServicesCategory;

  const { data: retailCategoriesData } = useGetRetailCategoriesQuery(undefined, { skip: !isRetailCategory });
  const { data: retailProductsData } = useGetRetailProductsQuery({ limit: 100 }, { skip: !isRetailCategory });
  const { data: foodCategoriesData } = useGetFoodCategoriesQuery(undefined, { skip: !isFoodCategory });
  const { data: foodFeedData } = useGetFoodPageFeedQuery(undefined, { skip: !isFoodCategory });
  const { data: foodDishesData } = useGetFoodDishesQuery({ limit: 100 }, { skip: !isFoodCategory });
  const { data: groceryCategoriesData } = useGetGroceryCategoriesQuery(undefined, { skip: !isGroceryCategory });
  const { data: groceryProductsData } = useGetGroceryProductsQuery({ limit: 100 }, { skip: !isGroceryCategory });
  const { data: pharmacyProductsData } = useGetPharmacyProductsQuery({ limit: 100 }, { skip: !isPharmacyCategory });
  const { data: servicesHomeData } = useGetServicesHomeQuery(undefined, { skip: !isServicesCategory });
  const { data: servicesCatalogData } = useGetServicesCatalogQuery(undefined, { skip: !isServicesCategory });

  // Dynamic products and categories from live API
  const [allProducts, setAllProducts] = useState<CatalogProductItem[]>([]);
  const [subcategories, setSubcategories] = useState<SubCategoryItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(() => {
    if (activeCategory === 'food') {
      return !foodDishesData || foodDishesData.length === 0;
    }
    if (activeCategory === 'grocery') {
      return !groceryProductsData || groceryProductsData.length === 0;
    }
    return !retailProductsData?.products || retailProductsData.products.length === 0;
  });

  // Sync RTK Retail Categories
  useEffect(() => {
    if (isRetailCategory && retailCategoriesData?.categories) {
      const mappedCats: SubCategoryItem[] = retailCategoriesData.categories.map((c: any) => ({
        id: String(c.slug || c.id || ''),
        name: String(c.name || c.titleEn || c.title || c.subCategoryName || ''),
        nameBN: c.nameBn || c.titleBn || c.nameBN || undefined,
        imageUrl: c.imageUrl,
      }));
      setSubcategories(mappedCats);
    }
  }, [isRetailCategory, retailCategoriesData]);

  // Sync RTK Retail Products
  useEffect(() => {
    if (isRetailCategory && retailProductsData?.products && retailProductsData.products.length > 0) {
      const mappedProds: CatalogProductItem[] = retailProductsData.products.map((p: any) => {
        const priceNum =
          typeof p.salesPrice === 'number'
            ? p.salesPrice
            : typeof p.price === 'number'
            ? p.price
            : parseFloat(String(p.price || 0).replace(/[^0-9.]/g, '')) || 0;

        const oldPriceNum =
          typeof p.oldPrice === 'number'
            ? p.oldPrice
            : typeof p.prevPrice === 'number'
            ? p.prevPrice
            : parseFloat(String(p.oldPrice || p.prevPrice || 0).replace(/[^0-9.]/g, '')) || 0;

        let discountBadge = p.discountBadge || p.badge || '';
        if (!discountBadge && oldPriceNum > priceNum && oldPriceNum > 0) {
          const pct = Math.round(((oldPriceNum - priceNum) / oldPriceNum) * 100);
          if (pct > 0) discountBadge = `${pct}% OFF`;
        }

        const brandStr = typeof p.brand === 'object' && p.brand
          ? (p.brand.name || p.brand.title || 'JADUBAZAR')
          : (p.brand || (typeof p.category === 'object' ? p.category?.name : p.category) || 'JADUBAZAR');
        const catSlugStr = typeof p.category === 'object' && p.category
          ? (p.category.slug || p.categorySlug || '')
          : (p.categorySlug || (typeof p.category === 'string' ? p.category : ''));
        const catNameStr = typeof p.category === 'object' && p.category
          ? (p.category.name || p.category.title || p.categoryName || '')
          : (p.categoryName || (typeof p.category === 'string' ? p.category : ''));

        return {
          id: String(p.id),
          brand: String(brandStr).toUpperCase(),
          title: isBangla && p.titleBn ? p.titleBn : p.name || p.title || '',
          categoryKey: 'ecommerce',
          subCategoryId: catSlugStr || catNameStr,
          subCategoryName: catNameStr || catSlugStr,
          discountBadge: discountBadge || undefined,
          originalPrice: oldPriceNum || priceNum,
          price: priceNum,
          rating: typeof p.rating === 'number' ? p.rating : 4.8,
          reviewsCount: typeof p.reviewsCount === 'number' ? p.reviewsCount : 24,
          specBadge: p.specBadge || p.badge || undefined,
          imageUrl: extractProductImage(p),
          inStock: p.inStock !== false && !p.outOfStock,
        };
      });
      setAllProducts(mappedProds);
      setIsLoading(false);
    }
  }, [isRetailCategory, retailProductsData, isBangla]);

  // Sync RTK Food Categories (prefer full foodFeedData.categories over sparse /food/categories)
  useEffect(() => {
    if (isFoodCategory) {
      const feedCats = Array.isArray(foodFeedData?.categories) ? foodFeedData.categories : [];
      const rawCats = Array.isArray(foodCategoriesData) ? foodCategoriesData : [];
      const sourceCats = feedCats.length >= rawCats.length ? feedCats : rawCats;
      if (sourceCats.length > 0) {
        const mappedCats: SubCategoryItem[] = sourceCats.map((c: any) => ({
          id: String(c.slug || c.id || ''),
          rawId: String(c.id || ''),
          name: String(c.name || c.title || ''),
          nameBN: c.nameBn || c.titleBn || undefined,
          imageUrl: c.imageUrl || c.image,
        }));
        setSubcategories(mappedCats);
      }
    }
  }, [isFoodCategory, foodCategoriesData, foodFeedData]);

  // Sync RTK Food Dishes
  useEffect(() => {
    if (isFoodCategory && foodDishesData && foodDishesData.length > 0) {
      const mappedProds: CatalogProductItem[] = foodDishesData.map((p: any) => ({
        id: String(p.id),
        brand: String(typeof p.restaurant === 'object' && p.restaurant ? (p.restaurant.name || 'JaduBazar Food') : (p.restaurant || 'JaduBazar Food')).toUpperCase(),
        title: isBangla && p.nameBn ? p.nameBn : p.name || p.title || '',
        categoryKey: 'food',
        subCategoryId: typeof p.category === 'object' && p.category ? (p.category.slug || String(p.category.id || '')) : String(p.categorySlug || p.category || p.categoryId || ''),
        subCategoryName: typeof p.category === 'object' && p.category ? (p.category.name || p.category.title || '') : String(p.categoryName || p.category || p.categorySlug || ''),
        subCategoryRawId: typeof p.category === 'object' && p.category?.id ? String(p.category.id) : (p.categoryId ? String(p.categoryId) : undefined),
        discountBadge: p.discountBadge || undefined,
        originalPrice: p.originalPrice || p.price,
        price: p.price,
        rating: typeof p.rating === 'number' ? p.rating : 4.8,
        reviewsCount: typeof p.reviewsCount === 'number' ? p.reviewsCount : 24,
        specBadge: p.isHot ? 'HOT' : undefined,
        imageUrl: extractProductImage(p),
        inStock: !p.isOutOfStock,
      }));
      setAllProducts(mappedProds);
      setIsLoading(false);
    }
  }, [isFoodCategory, foodDishesData, isBangla]);

  // Sync RTK Grocery Categories
  useEffect(() => {
    if (isGroceryCategory && groceryCategoriesData && groceryCategoriesData.length > 0) {
      const mappedCats: SubCategoryItem[] = groceryCategoriesData.map((c: any) => ({
        id: String(c.slug || c.id || ''),
        rawId: String(c.id || ''),
        name: String(c.name || c.title || ''),
        nameBN: c.nameBn || c.titleBn || undefined,
        imageUrl: resolveImageUrl(c.image || c.imageUrl || c.icon),
      }));
      setSubcategories(mappedCats);
    }
  }, [isGroceryCategory, groceryCategoriesData]);

  // Sync RTK Grocery Products
  useEffect(() => {
    if (isGroceryCategory && groceryProductsData && groceryProductsData.length > 0) {
      const mappedProds: CatalogProductItem[] = groceryProductsData.map((p: any) => {
        const priceNum = Number(p.price ?? p.salesPrice ?? 0);
        const rawOldPrice = p.prevPrice ?? p.oldPrice ?? null;
        const oldPriceNum = rawOldPrice !== null && Number(rawOldPrice) > priceNum ? Number(rawOldPrice) : undefined;
        const catObj = typeof p.category === 'object' && p.category ? p.category : null;
        const subCat = catObj ? (catObj.slug || catObj.name || catObj.id) : p.category;
        const subCatName = catObj ? (catObj.name || catObj.title || catObj.slug) : p.category;
        const subCatRawId = catObj?.id ? String(catObj.id) : undefined;

        return {
          id: String(p.id),
          brand: String(p.origin || p.brand?.name || p.brand || 'Jadu Fresh').toUpperCase(),
          title: isBangla && p.titleBn ? p.titleBn : p.name || p.title || '',
          categoryKey: 'grocery',
          subCategoryId: subCat,
          subCategoryName: subCatName,
          subCategoryRawId: subCatRawId,
          discountBadge: p.badge || (p.discount ? `${p.discount}% OFF` : undefined),
          originalPrice: oldPriceNum || priceNum,
          price: priceNum,
          rating: typeof p.rating === 'number' ? p.rating : 4.8,
          reviewsCount: typeof p.reviewsCount === 'number' ? p.reviewsCount : 24,
          imageUrl: extractProductImage(p),
          inStock: p.outOfStock !== true && p.availableStock !== 0,
        };
      });
      setAllProducts(mappedProds);
      setIsLoading(false);
    }
  }, [isGroceryCategory, groceryProductsData, isBangla]);

  // Fetch live products and categories from API (E-Commerce, Food, or Grocery) fallback
  useEffect(() => {
    let isMounted = true;

    // If RTK cache already supplied data, skip slow network blocking
    if (activeCategory === 'food') {
      if (foodDishesData && foodDishesData.length > 0) {
        setIsLoading(false);
        return;
      }
    } else if (activeCategory === 'grocery') {
      if (groceryProductsData && groceryProductsData.length > 0) {
        setIsLoading(false);
        return;
      }
    } else if (activeCategory === 'pharmacy') {
      setSubcategories(MAIN_CATEGORIES_DATA.pharmacy?.subcategories || []);
      if (pharmacyProductsData && pharmacyProductsData.length > 0) {
        const mappedProds: CatalogProductItem[] = pharmacyProductsData.map((p: any) => {
          const priceNum = Number(p.price ?? p.salesPrice ?? 0);
          const rawOldPrice = p.prevPrice ?? p.oldPrice ?? null;
          const oldPriceNum =
            rawOldPrice !== null && Number(rawOldPrice) > priceNum ? Number(rawOldPrice) : undefined;
          const catObj = typeof p.category === 'object' && p.category ? p.category : null;
          const grpObj = typeof p.group === 'object' && p.group ? p.group : null;
          const subCatId = String(
            p.categorySlug ||
            catObj?.slug ||
            (typeof p.category === 'string' ? p.category : '') ||
            grpObj?.slug ||
            (typeof p.group === 'string' ? p.group : '') ||
            p.therapeuticGroup ||
            'pharmacy'
          );
          const subCatName = String(
            p.categoryName ||
            catObj?.name ||
            catObj?.title ||
            (typeof p.category === 'string' ? p.category : '') ||
            grpObj?.name ||
            (typeof p.group === 'string' ? p.group : '') ||
            p.therapeuticGroup ||
            'Pharmacy'
          );
          return {
            id: String(p.id),
            brand: String(
              (typeof p.brand === 'object' && p.brand ? (p.brand.name || p.brand.title) : p.brand) ||
              p.genericName ||
              'PHARMACY'
            ).toUpperCase(),
            title: isBangla && p.titleBn ? p.titleBn : p.name || p.title || '',
            categoryKey: 'pharmacy',
            subCategoryId: subCatId,
            subCategoryName: subCatName,
            discountBadge: p.badge || (p.discount ? `${p.discount}% OFF` : undefined),
            originalPrice: oldPriceNum || priceNum,
            price: priceNum,
            rating: typeof p.rating === 'number' ? p.rating : 4.8,
            reviewsCount: typeof p.reviewsCount === 'number' ? p.reviewsCount : 24,
            imageUrl: extractProductImage(p),
            inStock: p.inStock !== false && !p.outOfStock,
            prescriptionRequired: Boolean(p.prescriptionRequired),
          };
        });
        setAllProducts(mappedProds);
        setIsLoading(false);
        return;
      }
    } else if (activeCategory === 'services') {
      setSubcategories(MAIN_CATEGORIES_DATA.services?.subcategories || []);
      const feed: any = (servicesHomeData as any)?.data || servicesHomeData || {};
      const catalogList: any[] = Array.isArray(servicesCatalogData)
        ? servicesCatalogData
        : Array.isArray(servicesCatalogData?.services)
        ? servicesCatalogData.services
        : Array.isArray(servicesCatalogData?.data)
        ? servicesCatalogData.data
        : [];

      const sectionBuckets: Array<{ items: any[]; defaultCat: string }> = [
        { items: catalogList, defaultCat: 'Home Service' },
        { items: Array.isArray(feed?.popularServices) ? feed.popularServices : [], defaultCat: 'Popular Services' },
        { items: Array.isArray(feed?.applianceRepair) ? feed.applianceRepair : [], defaultCat: 'Appliance Repair' },
        { items: Array.isArray(feed?.plumbing) ? feed.plumbing : [], defaultCat: 'Plumbing Services' },
        { items: Array.isArray(feed?.electrical) ? feed.electrical : [], defaultCat: 'Electrical Wiring' },
        { items: Array.isArray(feed?.cleaning) ? feed.cleaning : [], defaultCat: 'Home Cleaning' },
        { items: Array.isArray(feed?.homeImprovement) ? feed.homeImprovement : [], defaultCat: 'Home Painting' },
        { items: Array.isArray(feed?.personalCare) ? feed.personalCare : [], defaultCat: 'Personal Care' },
        { items: Array.isArray(feed?.otherServices) ? feed.otherServices : [], defaultCat: 'Other Services' },
      ];

      const seenIds = new Set<string>();
      const mappedServices: CatalogProductItem[] = [];
      for (const bucket of sectionBuckets) {
        for (const s of bucket.items) {
          if (!s) continue;
          const sid = String(s.id || s._id || s.slug || s.title || s.name || '');
          if (!sid || seenIds.has(sid)) continue;
          seenIds.add(sid);
          const rawPrice = s.price ?? s.basePrice ?? s.startingPrice ?? 500;
          const priceNum =
            typeof rawPrice === 'number'
              ? rawPrice
              : parseFloat(String(rawPrice).replace(/[^0-9.]/g, '')) || 500;
          const rawOld = s.oldPrice ?? s.prevPrice ?? 0;
          const oldPriceNum =
            typeof rawOld === 'number'
              ? rawOld
              : parseFloat(String(rawOld).replace(/[^0-9.]/g, '')) || 0;
          const catObj = typeof s.category === 'object' && s.category ? s.category : null;
          const subCatName = String(
            s.categoryName ||
            catObj?.name ||
            catObj?.title ||
            (typeof s.category === 'string' ? s.category : '') ||
            s.categoryTag ||
            s.serviceCategory ||
            bucket.defaultCat
          );
          const subCatId = String(
            s.categorySlug ||
            catObj?.slug ||
            subCatName
          );
          mappedServices.push({
            id: sid,
            brand: String(s.categoryTag || subCatName || 'JADUBAZAR SERVICE').toUpperCase(),
            title: isBangla && s.titleBn ? s.titleBn : s.title || s.defaultTitle || s.name || 'Home Service',
            categoryKey: 'services',
            subCategoryId: subCatId,
            subCategoryName: subCatName,
            discountBadge: s.discountBadge || s.badge || undefined,
            originalPrice: oldPriceNum > priceNum ? oldPriceNum : priceNum,
            price: priceNum,
            rating: typeof s.rating === 'number' ? s.rating : 4.8,
            reviewsCount: typeof s.reviewsCount === 'number' ? s.reviewsCount : 32,
            specBadge: s.duration || undefined,
            imageUrl: extractProductImage(s),
            inStock: true,
          });
        }
      }
      if (mappedServices.length > 0) {
        setAllProducts(mappedServices);
        setIsLoading(false);
      } else if (servicesHomeData || servicesCatalogData) {
        setAllProducts([]);
        setIsLoading(false);
      } else {
        setIsLoading(true);
      }
      return;
    } else {
      if (retailProductsData?.products && retailProductsData.products.length > 0) {
        setIsLoading(false);
        return;
      }
    }

    if (allProducts.length === 0) {
      setIsLoading(true);
    }

    if (activeCategory === 'food') {
      Promise.allSettled([
        foodService.getCategories(),
        foodService.getDishes({ limit: 100 }),
      ])
        .then(([catsRes, prodsRes]) => {
          if (!isMounted) return;

          if (catsRes.status === 'fulfilled' && Array.isArray(catsRes.value) && catsRes.value.length > 0) {
            const mappedCats: SubCategoryItem[] = catsRes.value.map((c: any) => ({
              id: String(c.slug || c.id || ''),
              name: String(c.name || c.title || ''),
              nameBN: c.nameBn || c.titleBn || undefined,
              imageUrl: c.imageUrl,
            }));
            setSubcategories(mappedCats);
          }

          if (prodsRes.status === 'fulfilled' && Array.isArray(prodsRes.value) && prodsRes.value.length > 0) {
            const mappedProds: CatalogProductItem[] = prodsRes.value.map((p: any) => ({
              id: String(p.id),
              brand: String(typeof p.restaurant === 'object' && p.restaurant ? (p.restaurant.name || 'JaduBazar Food') : (p.restaurant || 'JaduBazar Food')).toUpperCase(),
              title: isBangla && p.nameBn ? p.nameBn : p.name || p.title || '',
              categoryKey: 'food',
              subCategoryId: typeof p.category === 'object' && p.category ? (p.category.slug || '') : String(p.categorySlug || p.category || ''),
              subCategoryName: typeof p.category === 'object' && p.category ? (p.category.name || '') : String(p.category || p.categorySlug || ''),
              discountBadge: p.discountBadge || undefined,
              originalPrice: p.originalPrice || p.price,
              price: p.price,
              rating: typeof p.rating === 'number' ? p.rating : 4.8,
              reviewsCount: typeof p.reviewsCount === 'number' ? p.reviewsCount : 24,
              specBadge: p.isHot ? 'HOT' : undefined,
              imageUrl: extractProductImage(p),
              inStock: !p.isOutOfStock,
            }));
            setAllProducts(mappedProds);
          }
        })
        .catch((err) => {
          console.warn('[CategoryScreen] Failed to load food items:', err);
        })
        .finally(() => {
          if (isMounted) setIsLoading(false);
        });
    } else if (activeCategory === 'grocery') {
      Promise.allSettled([
        groceryService.getCategories(),
        groceryService.getProducts({ limit: 100 }),
      ])
        .then(([catsRes, prodsRes]) => {
          if (!isMounted) return;

          if (catsRes.status === 'fulfilled' && Array.isArray(catsRes.value) && catsRes.value.length > 0) {
            const mappedCats: SubCategoryItem[] = catsRes.value.map((c: any) => ({
              id: String(c.slug || c.id || ''),
              rawId: String(c.id || ''),
              name: String(c.name || c.title || ''),
              nameBN: c.nameBn || c.titleBn || undefined,
              imageUrl: resolveImageUrl(c.image || c.imageUrl || c.icon),
            }));
            setSubcategories(mappedCats);
          }

          if (prodsRes.status === 'fulfilled' && Array.isArray(prodsRes.value) && prodsRes.value.length > 0) {
            const mappedProds: CatalogProductItem[] = prodsRes.value.map((p: any) => {
              const priceNum = Number(p.price ?? p.salesPrice ?? 0);
              const rawOldPrice = p.prevPrice ?? p.oldPrice ?? null;
              const oldPriceNum = rawOldPrice !== null && Number(rawOldPrice) > priceNum ? Number(rawOldPrice) : undefined;
              const catObj = typeof p.category === 'object' && p.category ? p.category : null;
              const subCat = catObj ? (catObj.slug || catObj.name || catObj.id) : p.category;
              const subCatName = catObj ? (catObj.name || catObj.title || catObj.slug) : p.category;
              const subCatRawId = catObj?.id ? String(catObj.id) : undefined;

              return {
                id: String(p.id),
                brand: String(p.origin || p.brand?.name || p.brand || 'Jadu Fresh').toUpperCase(),
                title: isBangla && p.titleBn ? p.titleBn : p.name || p.title || '',
                categoryKey: 'grocery',
                subCategoryId: subCat,
                subCategoryName: subCatName,
                subCategoryRawId: subCatRawId,
                discountBadge: p.badge || (p.discount ? `${p.discount}% OFF` : undefined),
                originalPrice: oldPriceNum || priceNum,
                price: priceNum,
                rating: typeof p.rating === 'number' ? p.rating : 4.8,
                reviewsCount: typeof p.reviewsCount === 'number' ? p.reviewsCount : 24,
                imageUrl: extractProductImage(p),
                inStock: p.outOfStock !== true && p.availableStock !== 0,
              };
            });
            setAllProducts(mappedProds);
          } else {
            const fallbackList = [
              ...((groceryData as any)?.freshPicks || []),
              ...((groceryData as any)?.freshProduce || []),
              ...((groceryData as any)?.cookingEssentials || []),
              ...((groceryData as any)?.cleaningEssentials || []),
              ...((groceryData as any)?.snacksBeverages || []),
              ...((groceryData as any)?.dairyEggs || []),
              ...((groceryData as any)?.himalayaProducts || []),
            ];
            if (fallbackList.length > 0) {
              setAllProducts(
                fallbackList.map((p: any, idx: number) => ({
                  id: String(p.id || `groc-fb-${idx}`),
                  brand: String(p.brand || 'JADU FRESH').toUpperCase(),
                  title: isBangla && p.titleBn ? p.titleBn : p.title || p.name || '',
                  categoryKey: 'grocery',
                  subCategoryId: String(p.category || p.subCategory || 'grocery'),
                  subCategoryName: String(p.category || p.subCategory || 'Grocery'),
                  discountBadge: p.discountBadge || undefined,
                  originalPrice: Number(p.oldPrice || p.price || 0),
                  price: Number(p.price || 0),
                  rating: typeof p.rating === 'number' ? p.rating : 4.8,
                  reviewsCount: typeof p.reviewsCount === 'number' ? p.reviewsCount : 24,
                  imageUrl: extractProductImage(p),
                  inStock: true,
                }))
              );
            }
          }
        })
        .catch((err) => {
          console.warn('[CategoryScreen] Failed to load grocery items:', err);
        })
        .finally(() => {
          if (isMounted) setIsLoading(false);
        });
    } else if (activeCategory === 'pharmacy') {
      pharmacyService
        .getProducts({ limit: 100 })
        .then((prods) => {
          if (!isMounted) return;
          if (Array.isArray(prods) && prods.length > 0) {
            const mappedProds: CatalogProductItem[] = prods.map((p: any) => {
              const priceNum = Number(p.price ?? p.salesPrice ?? 0);
              const rawOldPrice = p.prevPrice ?? p.oldPrice ?? null;
              const oldPriceNum =
                rawOldPrice !== null && Number(rawOldPrice) > priceNum ? Number(rawOldPrice) : undefined;
              const catObj = typeof p.category === 'object' && p.category ? p.category : null;
              const grpObj = typeof p.group === 'object' && p.group ? p.group : null;
              return {
                id: String(p.id),
                brand: String(p.brand || p.genericName || 'PHARMACY').toUpperCase(),
                title: isBangla && p.titleBn ? p.titleBn : p.name || p.title || '',
                categoryKey: 'pharmacy',
                subCategoryId: String(
                  p.categorySlug || catObj?.slug || (typeof p.category === 'string' ? p.category : '') ||
                  grpObj?.slug || (typeof p.group === 'string' ? p.group : '') || p.therapeuticGroup || 'pharmacy'
                ),
                subCategoryName: String(
                  p.categoryName || catObj?.name || catObj?.title || (typeof p.category === 'string' ? p.category : '') ||
                  grpObj?.name || (typeof p.group === 'string' ? p.group : '') || p.therapeuticGroup || 'Pharmacy'
                ),
                discountBadge: p.badge || (p.discount ? `${p.discount}% OFF` : undefined),
                originalPrice: oldPriceNum || priceNum,
                price: priceNum,
                rating: typeof p.rating === 'number' ? p.rating : 4.8,
                reviewsCount: typeof p.reviewsCount === 'number' ? p.reviewsCount : 24,
                imageUrl: extractProductImage(p),
                inStock: p.inStock !== false && !p.outOfStock,
                prescriptionRequired: Boolean(p.prescriptionRequired),
              };
            });
            setAllProducts(mappedProds);
          } else {
            const sections = (pharmacyData as any)?.sections || [];
            const fallbackList = sections.flatMap((sec: any) => sec?.products || []);
            if (fallbackList.length > 0) {
              setAllProducts(
                fallbackList.map((p: any, idx: number) => ({
                  id: String(p.id || `pharm-fb-${idx}`),
                  brand: String(p.brand || 'PHARMACY').toUpperCase(),
                  title: isBangla && p.titleBn ? p.titleBn : p.name || p.title || '',
                  categoryKey: 'pharmacy',
                  subCategoryId: String(p.category || 'pharmacy'),
                  subCategoryName: String(p.category || 'Pharmacy'),
                  discountBadge: p.discountBadge || undefined,
                  originalPrice: Number(p.oldPrice || p.price || 0),
                  price: Number(p.price || 0),
                  rating: typeof p.rating === 'number' ? p.rating : 4.8,
                  reviewsCount: typeof p.reviewsCount === 'number' ? p.reviewsCount : 24,
                  imageUrl: extractProductImage(p),
                  inStock: true,
                }))
              );
            }
          }
        })
        .catch((err) => {
          console.warn('[CategoryScreen] Failed to load pharmacy items:', err);
        })
        .finally(() => {
          if (isMounted) setIsLoading(false);
        });
    } else {
      Promise.allSettled([
        retailService.getCategories(),
        retailService.getAllCatalogProducts(),
      ])
        .then(([catsRes, prodsRes]) => {
          if (!isMounted) return;

          if (catsRes.status === 'fulfilled' && catsRes.value.success && Array.isArray(catsRes.value.categories)) {
            const mappedCats: SubCategoryItem[] = catsRes.value.categories.map((c: any) => ({
              id: String(c.slug || c.id || ''),
              name: String(c.name || c.titleEn || c.title || c.subCategoryName || ''),
              nameBN: c.nameBn || c.titleBn || c.nameBN || undefined,
              imageUrl: c.imageUrl,
            }));
            setSubcategories(mappedCats);
          }

          if (prodsRes.status === 'fulfilled' && Array.isArray(prodsRes.value)) {
            const mappedProds: CatalogProductItem[] = prodsRes.value.map((p: any) => {
              const priceNum =
                typeof p.salesPrice === 'number'
                  ? p.salesPrice
                  : typeof p.price === 'number'
                  ? p.price
                  : parseFloat(String(p.price || 0).replace(/[^0-9.]/g, '')) || 0;

              const oldPriceNum =
                typeof p.oldPrice === 'number'
                  ? p.oldPrice
                  : typeof p.prevPrice === 'number'
                  ? p.prevPrice
                  : parseFloat(String(p.oldPrice || p.prevPrice || 0).replace(/[^0-9.]/g, '')) || 0;

              let discountBadge = p.discountBadge || p.badge || '';
              if (!discountBadge && oldPriceNum > priceNum && oldPriceNum > 0) {
                const pct = Math.round(((oldPriceNum - priceNum) / oldPriceNum) * 100);
                if (pct > 0) discountBadge = `${pct}% OFF`;
              }

              const brandStr = typeof p.brand === 'object' && p.brand
                ? (p.brand.name || p.brand.title || 'JADUBAZAR')
                : (p.brand || (typeof p.category === 'object' ? p.category?.name : p.category) || 'JADUBAZAR');
              const catSlugStr = typeof p.category === 'object' && p.category
                ? (p.category.slug || p.categorySlug || '')
                : (p.categorySlug || (typeof p.category === 'string' ? p.category : ''));
              const catNameStr = typeof p.category === 'object' && p.category
                ? (p.category.name || p.category.title || p.categoryName || '')
                : (p.categoryName || (typeof p.category === 'string' ? p.category : ''));

              return {
                id: String(p.id),
                brand: String(brandStr).toUpperCase(),
                title: isBangla && p.nameBn ? p.nameBn : p.name || p.title || '',
                categoryKey: 'ecommerce',
                subCategoryId: catSlugStr || catNameStr,
                subCategoryName: catNameStr || catSlugStr,
                discountBadge: discountBadge || undefined,
                originalPrice: oldPriceNum || priceNum,
                price: priceNum,
                rating: typeof p.rating === 'number' ? p.rating : 4.8,
                reviewsCount: typeof p.reviewsCount === 'number' ? p.reviewsCount : 24,
                specBadge: p.badge || undefined,
                imageUrl: extractProductImage(p),
                inStock: p.inStock !== false && !p.outOfStock,
              };
            });
            setAllProducts(mappedProds);
          }
        })
        .catch((err) => {
          console.warn('[CategoryScreen] Failed to load catalog products or categories:', err);
        })
        .finally(() => {
          if (isMounted) setIsLoading(false);
        });
    }

    return () => {
      isMounted = false;
    };
  }, [activeCategory, isBangla, pharmacyProductsData, servicesHomeData, servicesCatalogData]);

  // Dynamic Minimum & Maximum Prices for Active Category Products
  const catalogMinPrice = useMemo(() => {
    const catProds = allProducts.filter((p) => p.categoryKey === activeCategory || activeCategory === 'ecommerce');
    if (catProds.length === 0) return 0;
    return Math.min(...catProds.map((p) => p.price));
  }, [allProducts, activeCategory]);

  const catalogMaxPrice = useMemo(() => {
    const catProds = allProducts.filter((p) => p.categoryKey === activeCategory || activeCategory === 'ecommerce');
    if (catProds.length === 0) return 20000;
    return Math.max(...catProds.map((p) => p.price));
  }, [allProducts, activeCategory]);

  // State management
  const [selectedSubCat, setSelectedSubCatState] = useState<string | null>(activeSubCategory);
  const [sortOption, setSortOption] = useState<SortOption>('popularity');
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [isSortModalOpen, setIsSortModalOpen] = useState(false);
  const { isWishlisted, toggleWishlist } = useWishlist();
  const [visibleCount, setVisibleCount] = useState(8);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  // Price Range Slider Bar State
  const [minPrice, setMinPrice] = useState<number>(catalogMinPrice);
  const [maxPrice, setMaxPrice] = useState<number>(catalogMaxPrice);

  // Item Status State
  const [inStockOnly, setInStockOnly] = useState<boolean>(false);
  const [onSaleOnly, setOnSaleOnly] = useState<boolean>(false);

  React.useEffect(() => {
    setSelectedSubCatState(activeSubCategory);
    if (activeSubCategory && subCatScrollRef.current) {
      setTimeout(() => {
        subCatScrollRef.current?.scrollTo({ x: 120, animated: true });
      }, 100);
    }
  }, [activeSubCategory, activeCategory]);

  React.useEffect(() => {
    setMinPrice(catalogMinPrice);
    setMaxPrice(catalogMaxPrice);
  }, [catalogMinPrice, catalogMaxPrice]);

  const setSelectedSubCat = (sub: string | null) => {
    setSelectedSubCatState(sub);
    setActiveSubCategory(sub);
  };

  const subCatScrollRef = useRef<any>(null);

  // PanResponders for Left and Right Circle Handles
  const minPriceRef = useRef(minPrice);
  const maxPriceRef = useRef(maxPrice);
  minPriceRef.current = minPrice;
  maxPriceRef.current = maxPrice;

  const leftPanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderMove: (_, gestureState) => {
        const range = catalogMaxPrice - catalogMinPrice || 1;
        const delta = (gestureState.dx / 250) * range;
        const updated = Math.round(
          Math.max(
            catalogMinPrice,
            Math.min(maxPriceRef.current - 50, minPriceRef.current + delta)
          )
        );
        setMinPrice(updated);
      },
    })
  ).current;

  const rightPanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderMove: (_, gestureState) => {
        const range = catalogMaxPrice - catalogMinPrice || 1;
        const delta = (gestureState.dx / 250) * range;
        const updated = Math.round(
          Math.min(
            catalogMaxPrice,
            Math.max(minPriceRef.current + 50, maxPriceRef.current + delta)
          )
        );
        setMaxPrice(updated);
      },
    })
  ).current;

  // Active Filter Count
  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (selectedSubCat && selectedSubCat !== 'all') count += 1;
    if (minPrice > catalogMinPrice || maxPrice < catalogMaxPrice) count += 1;
    if (inStockOnly) count += 1;
    if (onSaleOnly) count += 1;
    return count;
  }, [selectedSubCat, minPrice, maxPrice, catalogMinPrice, catalogMaxPrice, inStockOnly, onSaleOnly]);

  const handleResetFilters = () => {
    setSelectedSubCat(null);
    setMinPrice(catalogMinPrice);
    setMaxPrice(catalogMaxPrice);
    setInStockOnly(false);
    setOnSaleOnly(false);
  };

  // Active Main Category Data
  const currentCategoryConfig = useMemo(() => {
    const base = MAIN_CATEGORIES_DATA[activeCategory] || {
      id: activeCategory,
      labelKey: activeCategory,
      title: activeCategory.toUpperCase(),
      subtitle: 'Browse quality items',
      color: activeCategoryColor,
      subcategories: [],
    };
    return {
      ...base,
      subcategories: subcategories.length > 0 ? subcategories : base.subcategories,
    };
  }, [activeCategory, activeCategoryColor, subcategories]);

  // Breadcrumb Title Formatting
  const formattedCategoryName = useMemo(() => {
    return activeCategory.toUpperCase();
  }, [activeCategory]);

  // Filtered and Sorted Product List
  const filteredProducts = useMemo(() => {
      const categoryList = allProducts.filter((item) => item.categoryKey === activeCategory);
      let list = categoryList;

      // 1. Subcategory Filter (gracefully fall back to categoryList if 0 matches)
      if (selectedSubCat && selectedSubCat !== 'all') {
        const subLower = selectedSubCat.toLowerCase().trim();
        const matchedCat = subcategories.find(
          (sc) =>
            sc.id.toLowerCase() === subLower ||
            (sc as any).rawId?.toLowerCase() === subLower ||
            sc.name.toLowerCase() === subLower
        );
        const targetSlug = matchedCat ? matchedCat.id.toLowerCase() : '';
        const targetName = matchedCat ? matchedCat.name.toLowerCase() : '';
        const targetRawId = matchedCat && (matchedCat as any).rawId ? (matchedCat as any).rawId.toLowerCase() : '';

        const subFiltered = list.filter((item) => {
          const itemSubLower = (item.subCategoryName || '').toLowerCase().trim();
          const itemIdLower = (item.subCategoryId || '').toLowerCase().trim();
          const itemRawIdLower = ((item as any).subCategoryRawId || '').toLowerCase().trim();
          const itemTitleLower = (item.title || '').toLowerCase().trim();

          if (
            itemSubLower === subLower ||
            itemIdLower === subLower ||
            (itemRawIdLower && itemRawIdLower === subLower) ||
            (targetSlug && (itemIdLower === targetSlug || itemSubLower.includes(targetSlug))) ||
            (targetName && (itemSubLower === targetName || itemSubLower.includes(targetName))) ||
            (targetRawId && itemRawIdLower === targetRawId) ||
            itemSubLower.includes(subLower) ||
            subLower.includes(itemSubLower) ||
            itemIdLower.includes(subLower) ||
            subLower.includes(itemIdLower)
          ) {
            return true;
          }

          const query = (targetName || targetSlug || subLower);
          return (
            // Grocery keyword matches
            (query.includes('veg') && (itemSubLower.includes('veg') || itemTitleLower.includes('shak') || itemTitleLower.includes('vegetable') || itemTitleLower.includes('onion') || itemTitleLower.includes('potato') || itemTitleLower.includes('tomato'))) ||
            (query.includes('fruit') && (itemSubLower.includes('fruit') || itemTitleLower.includes('apple') || itemTitleLower.includes('banana') || itemTitleLower.includes('fruit'))) ||
            (query.includes('meat') && (itemSubLower.includes('meat') || itemTitleLower.includes('chicken') || itemTitleLower.includes('beef') || itemTitleLower.includes('mutton'))) ||
            (query.includes('fish') && (itemSubLower.includes('fish') || itemTitleLower.includes('ilish') || itemTitleLower.includes('rui') || itemTitleLower.includes('prawn'))) ||
            (query.includes('dairy') && (itemSubLower.includes('dairy') || itemTitleLower.includes('milk') || itemTitleLower.includes('egg') || itemTitleLower.includes('ghee'))) ||
            (query.includes('egg') && (itemSubLower.includes('egg') || itemTitleLower.includes('egg'))) ||
            (query.includes('deal') && (itemSubLower.includes('deal') || itemTitleLower.includes('deal'))) ||
            (query.includes('rice') && (itemSubLower.includes('rice') || itemTitleLower.includes('rice') || itemTitleLower.includes('oil') || itemTitleLower.includes('dal') || itemTitleLower.includes('atta'))) ||
            (query.includes('oil') && (itemSubLower.includes('oil') || itemTitleLower.includes('oil'))) ||
            (query.includes('snack') && (itemSubLower.includes('snack') || itemTitleLower.includes('biscuit') || itemTitleLower.includes('cracker') || itemTitleLower.includes('noodles') || itemTitleLower.includes('tea'))) ||
            // Pharmacy keyword matches
            (query.includes('prescription') && (Boolean(item.prescriptionRequired) || itemSubLower.includes('prescription') || itemSubLower.includes('rx') || itemSubLower.includes('medicine'))) ||
            (query.includes('otc') && (itemSubLower.includes('otc') || itemSubLower.includes('first aid') || itemSubLower.includes('pain') || itemSubLower.includes('fever') || itemTitleLower.includes('napa') || itemTitleLower.includes('bandage'))) ||
            (query.includes('device') && (itemSubLower.includes('device') || itemTitleLower.includes('oximeter') || itemTitleLower.includes('thermometer') || itemTitleLower.includes('bp') || itemTitleLower.includes('nebulizer'))) ||
            (query.includes('hygiene') && (itemSubLower.includes('hygiene') || itemTitleLower.includes('sanitizer') || itemTitleLower.includes('mask') || itemTitleLower.includes('wash'))) ||
            (query.includes('baby') && (itemSubLower.includes('baby') || itemSubLower.includes('mother') || itemTitleLower.includes('diaper') || itemTitleLower.includes('infant'))) ||
            (query.includes('vitamin') && (itemSubLower.includes('vitamin') || itemSubLower.includes('supplement') || itemTitleLower.includes('vitamin') || itemTitleLower.includes('calcium') || itemTitleLower.includes('zinc'))) ||
            (query.includes('wellness') && (itemSubLower.includes('wellness') || itemSubLower.includes('nutrition') || itemTitleLower.includes('protein') || itemTitleLower.includes('ors'))) ||
            (query.includes('skin') && (itemSubLower.includes('skin') || itemSubLower.includes('hair') || itemTitleLower.includes('cream') || itemTitleLower.includes('lotion') || itemTitleLower.includes('shampoo'))) ||
            (query.includes('diabetic') && (itemSubLower.includes('diabet') || itemTitleLower.includes('insulin') || itemTitleLower.includes('glucometer') || itemTitleLower.includes('sugar'))) ||
            // Services keyword matches
            (query.includes('electrical') && (itemSubLower.includes('electric') || itemTitleLower.includes('electric') || itemTitleLower.includes('wiring') || itemTitleLower.includes('fan') || itemTitleLower.includes('switch'))) ||
            (query.includes('plumbing') && (itemSubLower.includes('plumb') || itemTitleLower.includes('plumb') || itemTitleLower.includes('pipe') || itemTitleLower.includes('tap') || itemTitleLower.includes('sanitary'))) ||
            ((query.includes('ac ') || query.includes('ac repair')) && (itemSubLower.includes('ac') || itemSubLower.includes('appliance') || itemTitleLower.includes('ac') || itemTitleLower.includes('air'))) ||
            (query.includes('cleaning') && (itemSubLower.includes('clean') || itemTitleLower.includes('clean') || itemTitleLower.includes('sofa') || itemTitleLower.includes('tank'))) ||
            (query.includes('appliance') && (itemSubLower.includes('appliance') || itemTitleLower.includes('fridge') || itemTitleLower.includes('washing') || itemTitleLower.includes('microwave') || itemTitleLower.includes('oven') || itemTitleLower.includes('geyser'))) ||
            (query.includes('painting') && (itemSubLower.includes('paint') || itemSubLower.includes('improvement') || itemTitleLower.includes('paint') || itemTitleLower.includes('wall'))) ||
            (query.includes('pest') && (itemSubLower.includes('pest') || itemTitleLower.includes('pest') || itemTitleLower.includes('cockroach') || itemTitleLower.includes('termite'))) ||
            (query.includes('shifting') && (itemSubLower.includes('shift') || itemTitleLower.includes('shift') || itemTitleLower.includes('mov'))) ||
            (query.includes('cctv') && (itemSubLower.includes('cctv') || itemSubLower.includes('security') || itemTitleLower.includes('cctv') || itemTitleLower.includes('camera'))) ||
            (query.includes('car') && (itemSubLower.includes('car') || itemTitleLower.includes('car') || itemTitleLower.includes('wash')))
          );
        });
        list = subFiltered;
      }

    // 2. Price Range Bar Filter
    list = list.filter((item) => item.price >= minPrice && item.price <= maxPrice);

    // 3. Item Status Filters
    if (inStockOnly) {
      list = list.filter((item) => item.inStock);
    }
    if (onSaleOnly) {
      list = list.filter((item) => !!item.discountBadge);
    }

    // Apply Sorting
    switch (sortOption) {
      case 'price_low':
        return [...list].sort((a, b) => a.price - b.price);
      case 'price_high':
        return [...list].sort((a, b) => b.price - a.price);
      case 'rating':
        return [...list].sort((a, b) => b.rating - a.rating);
      case 'newest':
        return [...list].reverse();
      case 'popularity':
      default:
        return list;
    }
  }, [
    allProducts,
    subcategories,
    activeCategory,
    selectedSubCat,
    minPrice,
    maxPrice,
    inStockOnly,
    onSaleOnly,
    sortOption,
  ]);

  const displayedProducts = filteredProducts.slice(0, visibleCount);

  // Auto reset visibleCount on category / subcategory change
  useEffect(() => {
    setVisibleCount(8);
  }, [activeCategory, selectedSubCat, activeSubCategory]);

  const lastScrollY = useRef(0);
  const isHeaderVisibleRef = useRef(true);
  const headerTranslateY = useRef(new Animated.Value(0)).current;
  const CAT_HEADER_TOTAL_HEIGHT = 54 + STICKY_CATEGORY_BAR_HEIGHT;

  const setStickyHeaderVisible = (visible: boolean) => {
    if (isHeaderVisibleRef.current === visible) return;
    isHeaderVisibleRef.current = visible;
    Animated.timing(headerTranslateY, {
      toValue: visible ? 0 : -54,
      duration: visible ? 180 : 200,
      useNativeDriver: true,
    }).start();
  };

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { layoutMeasurement, contentOffset, contentSize } = event.nativeEvent;
    const currentY = contentOffset.y;
    const dy = currentY - lastScrollY.current;
    const isAtBottomBounce =
      Boolean(contentSize?.height) &&
      currentY + layoutMeasurement.height >= contentSize.height - 12;

    if (currentY <= 10) {
      setStickyHeaderVisible(true);
    } else if (dy > 6 && currentY > 36) {
      setStickyHeaderVisible(false);
    } else if (dy < -4 && !isAtBottomBounce) {
      setStickyHeaderVisible(true);
    }
    lastScrollY.current = currentY;

    const paddingToBottom = 250;
    const isNearBottom =
      layoutMeasurement.height + currentY >= contentSize.height - paddingToBottom;

    if (isNearBottom && !isLoadingMore && displayedProducts.length < filteredProducts.length) {
      setIsLoadingMore(true);
      setTimeout(() => {
        setVisibleCount((prev) => Math.min(prev + 6, filteredProducts.length));
        setIsLoadingMore(false);
      }, 200);
    }
  };

  if (selectedProduct) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: isDarkMode ? '#0F172A' : '#F8FAFC',
        }}
      >
        <HomeStyleHeader
          onSelectCategory={(catId) => {
            closeProductDetails();
            setActiveCategory(catId);
            try {
              rootNavigate('HomeTab');
            } catch (e) {}
          }}
        />
        <View style={{ flex: 1 }}>
          <ProductDetailView />
        </View>
      </View>
    );
  }

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: isDarkMode ? '#0F172A' : '#F8FAFC',
      }}
    >
      {/* Top Safe Area Spacer */}
      <View
        style={{
          height: insets.top,
          backgroundColor: isDarkMode ? '#0F172A' : '#FFFFFF',
          zIndex: 60,
        }}
      />

      <View style={{ flex: 1, overflow: 'hidden' }}>
        {/* Animated Auto-Hide Top Header (Logo + Notification + Menu + Category Bar) */}
        <Animated.View
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            zIndex: 40,
            backgroundColor: isDarkMode ? '#0F172A' : '#FFFFFF',
            transform: [{ translateY: headerTranslateY }],
          }}
        >
          <View
            style={{
              height: 54,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingHorizontal: 16,
            }}
          >
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => rootNavigate('HomeTab')}
            >
              <HeaderLogo width={108} height={32} />
            </TouchableOpacity>

            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => rootNavigate('NotificationsTab')}
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 19,
                  backgroundColor: isDarkMode ? '#1E293B' : '#F1F5F9',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
                accessibilityLabel="Notifications"
              >
                <Ionicons
                  name="notifications-outline"
                  size={20}
                  color={isDarkMode ? '#F8FAFC' : '#0F172A'}
                />
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.75}
                onPress={openMenuDrawer}
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 19,
                  backgroundColor: isDarkMode ? '#1E293B' : '#F1F5F9',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
                accessibilityLabel="Menu"
              >
                <Ionicons
                  name="menu-outline"
                  size={22}
                  color={isDarkMode ? '#F8FAFC' : '#0F172A'}
                />
              </TouchableOpacity>
            </View>
          </View>
          <EcommerceStickyCategoryBar
            onSelectCategory={(catId) => {
              setActiveCategory(catId);
              setSelectedSubCat(null);
            }}
          />
        </Animated.View>

        {isLoading && allProducts.length === 0 ? (
          <View style={{ paddingTop: CAT_HEADER_TOTAL_HEIGHT, flex: 1 }}>
            <CategoryScreenSkeleton />
          </View>
        ) : (
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingTop: CAT_HEADER_TOTAL_HEIGHT, paddingBottom: 110 }}
            onScroll={handleScroll}
            scrollEventThrottle={16}
          >
          <View className="px-4 pt-3 pb-3 flex-row items-center justify-between">
            <Text className={`text-xs font-bold ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
              {filteredProducts.length} {isBangla ? 'টি পণ্য' : 'items'}
            </Text>

            <View className="flex-row items-center gap-2">
              {/* Grid / List View Toggle */}
              <View
                style={{
                  backgroundColor: isDarkMode ? '#1E293B' : '#FFFFFF',
                  borderColor: isDarkMode ? '#334155' : '#E2E8F0',
                  borderWidth: 1,
                }}
                className="flex-row items-center p-1 rounded-full gap-1"
              >
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => setViewMode('grid')}
                  style={{
                    backgroundColor: viewMode === 'grid' ? activeCategoryColor : 'transparent',
                  }}
                  className="w-8 h-8 rounded-full items-center justify-center"
                  accessibilityLabel="Grid View"
                >
                  <Ionicons
                    name="grid-outline"
                    size={16}
                    color={viewMode === 'grid' ? '#FFFFFF' : isDarkMode ? '#94A3B8' : '#64748B'}
                  />
                </TouchableOpacity>
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => setViewMode('list')}
                  style={{
                    backgroundColor: viewMode === 'list' ? activeCategoryColor : 'transparent',
                  }}
                  className="w-8 h-8 rounded-full items-center justify-center"
                  accessibilityLabel="List View"
                >
                  <Ionicons
                    name="list-outline"
                    size={18}
                    color={viewMode === 'list' ? '#FFFFFF' : isDarkMode ? '#94A3B8' : '#64748B'}
                  />
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => setIsFilterModalOpen(true)}
                style={{
                  backgroundColor:
                    activeFilterCount > 0
                      ? activeCategoryColor
                      : isDarkMode
                      ? '#1E293B'
                      : '#FFFFFF',
                }}
                className="w-10 h-10 rounded-full items-center justify-center relative"
                accessibilityLabel="Filter"
              >
                <Ionicons
                  name="options-outline"
                  size={20}
                  color={
                    activeFilterCount > 0
                      ? '#FFFFFF'
                      : isDarkMode
                      ? '#F8FAFC'
                      : '#0F172A'
                  }
                />
                {activeFilterCount > 0 && (
                  <View className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 items-center justify-center">
                    <Text className="text-[9px] font-black text-white">
                      {activeFilterCount}
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            </View>
          </View>

        {/* 4. 2-Column Product Cards Grid */}
        <View className="px-4">
          {filteredProducts.length === 0 ? (
            <View className="py-16 px-6 items-center justify-center">
              <View className="w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-800 items-center justify-center mb-4">
                <Ionicons name="bag-outline" size={32} color={activeCategoryColor} />
              </View>
              <Text className={`text-lg font-black mb-1 ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
                {isBangla ? 'কোন পণ্য পাওয়া যায়নি' : 'No products found'}
              </Text>
              <Text className="text-xs text-slate-400 text-center mb-4">
                {isBangla
                  ? 'অনুগ্রহ করে অন্য সাবক্যাটাগরি বা ফিল্টার পরিবর্তন করে দেখুন'
                  : 'Try choosing a different subcategory or adjusting your price filters.'}
              </Text>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={handleResetFilters}
                style={{ backgroundColor: activeCategoryColor }}
                className="px-5 py-2.5 rounded-full"
              >
                <Text className="text-white text-xs font-black">
                  {isBangla ? 'ফিল্টার রিসেট করুন' : 'Reset Filters'}
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View className={viewMode === 'list' ? 'gap-y-3' : 'flex-row flex-wrap justify-between gap-y-4'}>
              {displayedProducts.map((prod) => (
                <CategoryProductCard
                  key={prod.id}
                  prod={prod}
                  isDarkMode={isDarkMode}
                  activeCategoryColor={activeCategoryColor}
                  isFaved={isWishlisted(prod.id)}
                  viewMode={viewMode}
                  onPress={() => {
                    if (prod.categoryKey === 'services') {
                      openServiceDetails({
                        id: prod.id,
                        categoryTag: prod.subCategoryName || prod.brand,
                        title: prod.title,
                        description: `${prod.brand} - ${prod.title}`,
                        rating: prod.rating,
                        duration: prod.specBadge,
                        price: prod.price,
                        imageUrl: prod.imageUrl,
                      });
                      return;
                    }
                    openProductDetails({
                      id: prod.id,
                      title: prod.title,
                      brand: prod.brand,
                      category: prod.categoryKey,
                      price: `৳${formatAmount(prod.price)}`,
                      oldPrice: prod.originalPrice > prod.price ? `৳${formatAmount(prod.originalPrice)}` : undefined,
                      rating: prod.rating,
                      reviewsCount: prod.reviewsCount,
                      imageUrl: prod.imageUrl,
                      description: `${prod.brand} - ${prod.title}. High quality item available for instant delivery.`,
                    });
                  }}
                  onToggleWishlist={() =>
                    toggleWishlist({
                      id: prod.id,
                      title: prod.title,
                      price: prod.price,
                      image: prod.imageUrl,
                    })
                  }
                  onAddToCart={(e) => {
                    const pageX = e?.nativeEvent?.pageX || 100;
                    const pageY = e?.nativeEvent?.pageY || 200;
                    triggerFlyToCart({
                      startX: pageX - 18,
                      startY: pageY - 18,
                      imageUrl: prod.imageUrl,
                      onComplete: () => {
                        cartStore.addItem({
                          id: prod.id,
                          name: prod.title,
                          price: prod.price,
                          originalPrice: prod.originalPrice,
                          image: prod.imageUrl,
                          category: prod.categoryKey,
                        });
                      },
                    });
                  }}
                />
              ))}
          </View>
          )}
        </View>

        {/* 5. Auto-Load Spinner on Scroll */}
        {displayedProducts.length < filteredProducts.length && isLoadingMore ? (
          <View className="mt-6 mb-4 px-4 items-center justify-center flex-row gap-2">
            <ActivityIndicator size="small" color={activeCategoryColor} />
            <Text className="text-xs font-semibold text-slate-400">
              {isBangla ? 'আরও পণ্য লোড হচ্ছে...' : 'Loading more products...'}
            </Text>
          </View>
        ) : null}
      </ScrollView>
      )}
      </View>

      {/* LEFT-SIDE FILTER DRAWER MODAL */}
      <Modal
        visible={isFilterModalOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setIsFilterModalOpen(false)}
      >
        <TouchableWithoutFeedback onPress={() => setIsFilterModalOpen(false)}>
          <View className="flex-1 bg-black/55 flex-row justify-start">
            <TouchableWithoutFeedback>
              <View
                style={{
                  width: '82%',
                  maxWidth: 340,
                  height: '100%',
                  paddingTop: insets.top,
                  borderTopRightRadius: 24,
                  borderBottomRightRadius: 24,
                }}
                className={`${
                  isDarkMode ? 'bg-slate-900' : 'bg-white'
                }`}
              >
                {/* Modal Header */}
                <View
                  className={`flex-row items-center justify-between p-4 px-5 border-b ${
                    isDarkMode ? 'border-slate-800' : 'border-slate-100'
                  }`}
                >
                  <View className="flex-row items-center gap-2">
                    <Ionicons name="options" size={20} color={activeCategoryColor} />
                    <Text
                      className={`text-lg font-black ${
                        isDarkMode ? 'text-slate-50' : 'text-slate-900'
                      }`}
                    >
                      Filter Products
                    </Text>
                    {activeFilterCount > 0 && (
                      <View
                        style={{ backgroundColor: activeCategoryColor }}
                        className="px-2 py-0.5 rounded-full"
                      >
                        <Text className="text-white text-[10px] font-black">
                          {activeFilterCount}
                        </Text>
                      </View>
                    )}
                  </View>

                  <View className="flex-row items-center gap-3">
                    {activeFilterCount > 0 && (
                      <TouchableOpacity onPress={handleResetFilters}>
                        <Text className="text-xs font-bold text-red-500">Reset All</Text>
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity
                      onPress={() => setIsFilterModalOpen(false)}
                      className={`p-1.5 rounded-full ${
                        isDarkMode ? 'bg-slate-800' : 'bg-slate-100'
                      }`}
                    >
                      <Ionicons
                        name="close"
                        size={18}
                        color={isDarkMode ? '#F8FAFC' : '#475569'}
                      />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Filter Options Scroll Area */}
                <ScrollView showsVerticalScrollIndicator={false} className="p-5 gap-6">
                  {/* 1. Categories / Subcategories */}
                  <View>
                    <Text className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-2.5">
                      Categories
                    </Text>
                    <View className="flex-row flex-wrap gap-2">
                      <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={() => setSelectedSubCat(null)}
                        style={
                          !selectedSubCat || selectedSubCat === 'all'
                            ? { backgroundColor: activeCategoryColor, borderColor: activeCategoryColor }
                            : undefined
                        }
                        className={`px-3.5 py-1.5 rounded-full border ${
                          !selectedSubCat || selectedSubCat === 'all'
                            ? ''
                            : isDarkMode
                            ? 'bg-slate-800 border-slate-700'
                            : 'bg-slate-100 border-slate-200/80'
                        }`}
                      >
                        <Text
                          className={`text-xs font-extrabold ${
                            !selectedSubCat || selectedSubCat === 'all'
                              ? 'text-white'
                              : isDarkMode
                              ? 'text-slate-300'
                              : 'text-slate-700'
                          }`}
                        >
                          All Categories
                        </Text>
                      </TouchableOpacity>

                      {currentCategoryConfig.subcategories.map((sub) => {
                        const subName = String(sub?.name || sub?.nameBN || sub?.id || '');
                        const subId = String(sub?.id || '');
                        const selLower = (selectedSubCat || '').toLowerCase().trim();
                        const isSelected =
                          Boolean(selLower && (selLower === subName.toLowerCase().trim() || selLower === subId.toLowerCase().trim()));
                        return (
                          <TouchableOpacity
                            key={sub.id || subName}
                            activeOpacity={0.8}
                            onPress={() => setSelectedSubCat(isSelected ? null : (sub.name || subName))}
                            style={
                              isSelected
                                ? { backgroundColor: activeCategoryColor, borderColor: activeCategoryColor }
                                : undefined
                            }
                            className={`px-3.5 py-1.5 rounded-full border ${
                              isSelected
                                ? ''
                                : isDarkMode
                                ? 'bg-slate-800 border-slate-700'
                                : 'bg-slate-100 border-slate-200/80'
                            }`}
                          >
                            <Text
                              className={`text-xs font-extrabold ${
                                isSelected
                                  ? 'text-white'
                                  : isDarkMode
                                  ? 'text-slate-300'
                                  : 'text-slate-700'
                              }`}
                            >
                              {isBangla && sub.nameBN ? sub.nameBN : subName}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>

                  {/* 2. Interactive Dual-Circle Price Range Slider */}
                  <View
                    className={`pt-4 border-t ${
                      isDarkMode ? 'border-slate-800' : 'border-slate-100'
                    }`}
                  >
                    {/* Header Title & Current Selected Range */}
                    <View className="flex-row items-center justify-between mb-2">
                      <Text className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                        Price Range
                      </Text>
                      <View
                        className={`px-3 py-1 rounded-full border ${
                          isDarkMode
                            ? 'bg-slate-800 border-slate-700'
                            : 'bg-slate-100 border-slate-200'
                        }`}
                      >
                        <Text
                          className={`text-xs font-black ${
                            isDarkMode ? 'text-slate-100' : 'text-slate-800'
                          }`}
                        >
                          ৳{minPrice.toLocaleString()} — ৳{maxPrice.toLocaleString()}
                        </Text>
                      </View>
                    </View>

                    {/* Dual Handle Interactive Range Track */}
                    {(() => {
                      const totalRange = catalogMaxPrice - catalogMinPrice || 1;
                      const leftPct = Math.max(
                        0,
                        Math.min(92, ((minPrice - catalogMinPrice) / totalRange) * 100)
                      );
                      const rightPct = Math.max(
                        leftPct + 4,
                        Math.min(94, ((maxPrice - catalogMinPrice) / totalRange) * 100)
                      );

                      return (
                        <View className="my-4 px-2 py-2 relative justify-center">
                          {/* Background Range Track Line */}
                          <View
                            className={`h-3 w-full rounded-full ${
                              isDarkMode ? 'bg-slate-800' : 'bg-slate-200'
                            }`}
                          />

                          {/* Highlighted Selected Range Color Bar */}
                          <View
                            style={{
                              position: 'absolute',
                              left: `${leftPct}%`,
                              width: `${Math.max(4, rightPct - leftPct)}%`,
                              height: 12,
                              backgroundColor: activeCategoryColor,
                              borderRadius: 999,
                            }}
                          />

                          {/* Left Circle Handle (Min Price Circle) */}
                          <View
                            {...leftPanResponder.panHandlers}
                            style={{
                              position: 'absolute',
                              left: `${Math.max(0, leftPct - 3)}%`,
                              width: 26,
                              height: 26,
                              borderRadius: 13,
                              backgroundColor: '#FFFFFF',
                              borderColor: activeCategoryColor,
                              borderWidth: 3.5,
                              elevation: 5,
                              shadowColor: '#000',
                              shadowOffset: { width: 0, height: 2 },
                              shadowOpacity: 0.25,
                              shadowRadius: 4,
                              alignItems: 'center',
                              justifyContent: 'center',
                              zIndex: 30,
                            }}
                          />

                          {/* Right Circle Handle (Max Price Circle) */}
                          <View
                            {...rightPanResponder.panHandlers}
                            style={{
                              position: 'absolute',
                              left: `${Math.min(92, rightPct - 2)}%`,
                              width: 26,
                              height: 26,
                              borderRadius: 13,
                              backgroundColor: '#FFFFFF',
                              borderColor: activeCategoryColor,
                              borderWidth: 3.5,
                              elevation: 5,
                              shadowColor: '#000',
                              shadowOffset: { width: 0, height: 2 },
                              shadowOpacity: 0.25,
                              shadowRadius: 4,
                              alignItems: 'center',
                              justifyContent: 'center',
                              zIndex: 30,
                            }}
                          />
                        </View>
                      );
                    })()}

                    {/* Low Price to High Price Range Line Markers */}
                    <View className="flex-row justify-between items-center px-1">
                      <Text className="text-[10px] font-extrabold text-slate-400">
                        Low: ৳{catalogMinPrice.toLocaleString()}
                      </Text>
                      <Text className="text-[10px] font-extrabold text-slate-400">
                        High: ৳{catalogMaxPrice.toLocaleString()}
                      </Text>
                    </View>
                  </View>
                </ScrollView>

                {/* Modal Footer */}
                <View
                  className={`p-4 px-5 border-t flex-row items-center gap-3 ${
                    isDarkMode ? 'border-slate-800' : 'border-slate-100'
                  }`}
                >
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={handleResetFilters}
                    className={`py-3 px-5 rounded-full border ${
                      isDarkMode
                        ? 'border-slate-700 bg-slate-800'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <Text
                      className={`text-xs font-bold ${
                        isDarkMode ? 'text-slate-300' : 'text-slate-700'
                      }`}
                    >
                      Reset
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={() => setIsFilterModalOpen(false)}
                    style={{ backgroundColor: activeCategoryColor }}
                    className="flex-1 py-3.5 rounded-full items-center justify-center shadow-md flex-row gap-2"
                  >
                    <Ionicons name="checkmark-sharp" size={18} color="#FFFFFF" />
                    <Text className="text-white text-xs sm:text-sm font-black">
                      Apply Filters ({filteredProducts.length})
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      {/* SORT MODAL SHEET */}
      <Modal
        visible={isSortModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsSortModalOpen(false)}
      >
        <TouchableWithoutFeedback onPress={() => setIsSortModalOpen(false)}>
          <View className="flex-1 bg-black/50 justify-end">
            <TouchableWithoutFeedback>
              <View
                className={`w-full p-5 rounded-t-3xl border-t ${
                  isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
                }`}
              >
                <View
                  className={`flex-row items-center justify-between pb-3 border-b mb-3 ${
                    isDarkMode ? 'border-slate-800' : 'border-slate-100'
                  }`}
                >
                  <Text
                    className={`text-lg font-black ${
                      isDarkMode ? 'text-slate-50' : 'text-slate-900'
                    }`}
                  >
                    Sort By
                  </Text>
                  <TouchableOpacity
                    onPress={() => setIsSortModalOpen(false)}
                    className={`p-1.5 rounded-full ${
                      isDarkMode ? 'bg-slate-800' : 'bg-slate-100'
                    }`}
                  >
                    <Ionicons
                      name="close"
                      size={18}
                      color={isDarkMode ? '#F8FAFC' : '#475569'}
                    />
                  </TouchableOpacity>
                </View>

                {(
                  [
                    { id: 'popularity', label: 'Popularity' },
                    { id: 'price_low', label: 'Price: Low to High' },
                    { id: 'price_high', label: 'Price: High to Low' },
                    { id: 'rating', label: 'Highest Rating' },
                    { id: 'newest', label: 'Newest Arrivals' },
                  ] as const
                ).map((option) => (
                  <TouchableOpacity
                    key={option.id}
                    onPress={() => {
                      setSortOption(option.id);
                      setIsSortModalOpen(false);
                    }}
                    className={`flex-row items-center justify-between py-3 border-b ${
                      isDarkMode ? 'border-slate-800/60' : 'border-slate-100'
                    }`}
                  >
                    <Text
                      style={{
                        color:
                          sortOption === option.id
                            ? activeCategoryColor
                            : isDarkMode
                            ? '#E2E8F0'
                            : '#1E293B',
                      }}
                      className="text-sm font-extrabold"
                    >
                      {option.label}
                    </Text>
                    {sortOption === option.id ? (
                      <Ionicons name="checkmark" size={18} color={activeCategoryColor} />
                    ) : null}
                  </TouchableOpacity>
                ))}
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </View>
  );
};
