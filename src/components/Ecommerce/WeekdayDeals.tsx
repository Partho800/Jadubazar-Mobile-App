import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  View,
  TouchableOpacity,
  ScrollView,
  Image,
  useWindowDimensions,
  StyleSheet,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { useProduct } from '../../context/ProductContext';
import { useCategory } from '../../context/CategoryContext';
import { rootNavigate } from '../../navigation/navigationRef';
import { AppText as Text } from '../common/AppText';
import { useCartQuantities } from '../../hooks/useCartQuantities';
import { CardCartStepper } from '../common/CardCartStepper';
import { useFlyToCart } from '../../context/FlyToCartContext';
import { isProductOutOfStock } from '../../utils/stock';
import { extractProductVariants } from '../../utils/productVariants';
import { openVariantPicker } from '../common/VariantPickerModal';
import { cartStore } from '../../store/cartStore';
import { mapRetailProduct } from '../../api/services/retail.service';
import { ecommerceData, groceryData, pharmacyData } from '../../data/productsData';

export interface DealProductItem {
  id: string;
  name: string;
  badge?: string;
  discountAmount?: string;
  unit: string;
  originalPrice?: string;
  salePrice: string;
  salePriceNumber: number;
  image: string;
  brand?: string;
}

export interface DealCategoryTab {
  id: string;
  name: string;
  nameBn?: string;
  products: DealProductItem[];
}

interface WeekdayDealsProps {
  categories?: any[];
  fallbackCategories?: any[];
  fallbackCatalog?: any[];
  targetVertical?: 'ecommerce' | 'grocery' | 'pharmacy';
  homeData?: any;
  items?: any[];
  title?: string;
  hideDays?: boolean;
  initialCountdown?: {
    days?: number;
    hours?: number;
    minutes?: number;
    seconds?: number;
  };
  defaultCategoryId?: string;
  reverseCategories?: boolean;
  showCardBadge?: boolean;
}

// 1. Fishtail Swallowtail Ribbon Badge matching exact reference image
const SwallowtailRibbon: React.FC<{ amount: string; color?: string }> = ({ amount, color }) => {
  const width = 34;
  const height = 40;
  const notch = 7;
  // Swallowtail (inverted V cut at bottom)
  const path = `M 0 0 H ${width} V ${height} L ${width / 2} ${height - notch} L 0 ${height} Z`;

  return (
    <View style={styles.ribbonContainer} pointerEvents="none">
      <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <Path d={path} fill={color || '#2563EB'} />
      </Svg>
      <View style={[styles.ribbonTextContainer, { bottom: notch }]}>
        <Text numberOfLines={1} style={styles.ribbonAmountText}>
          {amount}
        </Text>
        <Text numberOfLines={1} style={styles.ribbonOffText}>
          OFF
        </Text>
      </View>
    </View>
  );
};

// Map any raw product item to a normalized DealProductItem
function mapToDealProduct(item: any, idx: number, isBangla: boolean = false): DealProductItem {
  const norm = mapRetailProduct(item);
  const priceNum =
    typeof norm.salesPrice === 'number'
      ? norm.salesPrice
      : parseInt(String(norm.price || '0').replace(/[^0-9]/g, '')) || 0;
  const parsedOld = parseInt(String(norm.oldPrice || '0').replace(/[^0-9]/g, '')) || 0;
  const oldPriceNum =
    parsedOld > priceNum
      ? parsedOld
      : priceNum > 1000
      ? priceNum + 500
      : priceNum > 100
      ? priceNum + 50
      : priceNum + 15;
  const diff = oldPriceNum > priceNum ? oldPriceNum - priceNum : 15;

  const resolvedName =
    isBangla && norm.titleBn
      ? norm.titleBn
      : norm.title !== 'Product'
      ? norm.title
      : item?.defaultTitle || norm.title;

  return {
    id: String(norm.id || `deal-${idx}`),
    name: resolvedName,
    badge: norm.discountBadge || (idx === 0 ? 'Most Picked' : undefined),
    discountAmount: `৳${diff.toLocaleString()}`,
    unit: norm.weight || item?.specBadge || 'Per Piece',
    originalPrice: `৳${oldPriceNum.toLocaleString()}`,
    salePrice: `৳${priceNum.toLocaleString()}`,
    salePriceNumber: priceNum,
    image: norm.imageUrl || '',
    brand: norm.brand,
  };
}

// Real Ecommerce Categories from API catalog
const API_BASE_CATEGORIES = [
  {
    id: 'mens-fashion',
    name: "Men's Fashion",
    nameBn: 'পুরুষদের ফ্যাশন',
    slug: 'mens-fashion',
    dataKey: 'trendyFashion',
  },
  {
    id: 'shoes-footwear',
    name: 'Shoes & Footwear',
    nameBn: 'জুতো ও ফুটওয়্যার',
    slug: 'shoes-footwear',
    dataKey: 'newArrivals',
  },
  {
    id: 'watches-bags',
    name: 'Watches & Bags',
    nameBn: 'ঘড়ি ও ব্যাগ',
    slug: 'watches-bags',
    dataKey: 'watchesAccessories',
  },
  {
    id: 'womens-fashion',
    name: "Women's Fashion",
    nameBn: 'নারীদের ফ্যাশন',
    slug: 'womens-fashion',
    dataKey: 'trendyFashion',
  },
  {
    id: 'beauty-care',
    name: 'Beauty & Care',
    nameBn: 'বিউটি ও কেয়ার',
    slug: 'beauty-care',
    dataKey: 'beautyCosmetics',
  },
  {
    id: 'tech-gadgets',
    name: 'Tech & Gadgets',
    nameBn: 'টেক ও গ্যাজেটস',
    slug: 'tech-gadgets',
    dataKey: 'smartElectronics',
  },
  {
    id: 'flash-deals',
    name: 'Flash Deals',
    nameBn: 'ফ্ল্যাশ ডিল',
    slug: 'flash-deals',
    dataKey: 'bestSellers',
  },
  {
    id: 'home-decor',
    name: 'Home & Decor',
    nameBn: 'হোম ও ডেকর',
    slug: 'home-decor',
    dataKey: 'homeDecor',
  },
];

export const WeekdayDeals: React.FC<WeekdayDealsProps> = ({
  categories,
  fallbackCategories,
  fallbackCatalog,
  targetVertical = 'ecommerce',
  homeData,
  items,
  title,
  hideDays = false,
  initialCountdown,
  defaultCategoryId,
  reverseCategories = false,
  showCardBadge = true,
}) => {
  const { isDarkMode } = useTheme();
  const { isBangla } = useLanguage();
  const { openProductDetails } = useProduct();
  const { setActiveCategory, setActiveSubCategory } = useCategory();
  const { getQty, decrement } = useCartQuantities();
  const { triggerFlyToCart } = useFlyToCart();
  const { width } = useWindowDimensions();

  // State for interactive tab selection
  const [selectedCategory, setSelectedCategory] = useState<string>(
    defaultCategoryId ||
      (targetVertical === 'grocery'
        ? 'fresh-produce'
        : targetVertical === 'pharmacy'
        ? 'medicines'
        : 'mens-fashion')
  );
  const [addedId, setAddedId] = useState<string | null>(null);
  const accentColor =
    targetVertical === 'grocery'
      ? '#059669'
      : targetVertical === 'pharmacy'
      ? '#009689'
      : '#2563EB';

  // Live countdown timer ticking down every 1 second
  const [timeLeft, setTimeLeft] = useState({
    days: initialCountdown?.days ?? 1,
    hours: initialCountdown?.hours ?? 5,
    minutes: initialCountdown?.minutes ?? 18,
    seconds: initialCountdown?.seconds ?? 56,
  });

  useEffect(() => {
    if (!initialCountdown) return;
    setTimeLeft({
      days: initialCountdown.days ?? 0,
      hours: initialCountdown.hours ?? 0,
      minutes: initialCountdown.minutes ?? 0,
      seconds: initialCountdown.seconds ?? 0,
    });
  }, [
    initialCountdown?.days,
    initialCountdown?.hours,
    initialCountdown?.minutes,
    initialCountdown?.seconds,
  ]);

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev.seconds > 0) {
          return { ...prev, seconds: prev.seconds - 1 };
        } else if (prev.minutes > 0) {
          return { ...prev, minutes: prev.minutes - 1, seconds: 59 };
        } else if (prev.hours > 0) {
          return { ...prev, hours: prev.hours - 1, minutes: 59, seconds: 59 };
        } else if (prev.days > 0) {
          return { ...prev, days: prev.days - 1, hours: 23, minutes: 59, seconds: 59 };
        }
        return prev;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Card width calculated for ~2.75 cards visible on screen
  const cardWidth = useMemo(() => {
    const computed = (width - 32) / 2.75;
    return Math.min(Math.round(computed), 145);
  }, [width]);

  // Build the Real Category Tabs list from API / Catalog
  const categoriesList = useMemo(() => {
    const baseSource = Array.isArray(categories)
      ? categories
      : fallbackCategories && fallbackCategories.length > 0
      ? fallbackCategories
      : API_BASE_CATEGORIES;

    const base = baseSource.map((cat, idx) => ({
      id: String(cat.id || cat._id || cat.slug || `cat-${idx}`),
      name: cat.name || cat.title || cat.categoryName || 'Category',
      nameBn: cat.nameBn || cat.titleBn,
      slug: cat.slug || cat.id || cat._id,
    }));

    return reverseCategories ? [...base].reverse() : base;
  }, [categories, fallbackCategories, reverseCategories]);

  const cardsScrollRef = useRef<any>(null);

  // Set initial selected category to first available
  useEffect(() => {
    if (categoriesList.length > 0 && !categoriesList.some((c) => c.id === selectedCategory)) {
      setSelectedCategory(categoriesList[0].id);
    }
  }, [categoriesList, selectedCategory]);

  // When selectedCategory changes, scroll products back to start
  useEffect(() => {
    cardsScrollRef.current?.scrollTo({ x: 0, y: 0, animated: false });
  }, [selectedCategory]);

  // Get real products for the selected category
  const activeProducts = useMemo<DealProductItem[]>(() => {
    const selectedCat =
      categoriesList.find((c) => c.id === selectedCategory) ||
      categoriesList[0];

    const pharmacySections = pharmacyData?.sections || [];
    const defaultVerticalFallback =
      targetVertical === 'grocery'
        ? groceryData?.happyHour || groceryData?.freshPicks || []
        : targetVertical === 'pharmacy'
        ? homeData?.everydayMedicines || pharmacySections[0]?.products || []
        : ecommerceData?.bestSellers || [];

    if (!selectedCat) {
      if (items && Array.isArray(items) && items.length > 0) {
        return items.map((p: any, i: number) => mapToDealProduct(p, i, isBangla));
      }
      return defaultVerticalFallback.map((p: any, i: number) =>
        mapToDealProduct(p, i, isBangla)
      );
    }

    // 1. Check if category from API categories has live embedded products
    if (categories && Array.isArray(categories) && categories.length > 0) {
      const found = categories.find(
        (c) =>
          String(c.id || c._id || c.slug) === selectedCat.id ||
          c.slug === selectedCat.slug ||
          c.name === selectedCat.name
      );
      if (found && Array.isArray(found.products) && found.products.length > 0) {
        return found.products.map((p: any, i: number) =>
          mapToDealProduct(p, i, isBangla)
        );
      }
    }

    const nameLower = (selectedCat.name || '').toLowerCase();
    const slugLower = (selectedCat.slug || '').toLowerCase();
    const idLower = String(selectedCat.id || '').toLowerCase();
    const fullKey = `${nameLower} ${slugLower} ${idLower}`;

    // 2. Match against passed live `items` by category id / slug / name
    if (items && Array.isArray(items) && items.length > 0) {
      const itemMatches = items.filter((prod: any) => {
        const pCatId = String(prod?.category?.id || prod?.categoryId || '').toLowerCase();
        const pCatSlug = String(prod?.category?.slug || prod?.categorySlug || '').toLowerCase();
        const pCatName = String(
          typeof prod?.category === 'string' ? prod.category : prod?.category?.name || prod?.categoryName || ''
        ).toLowerCase();
        return (
          (idLower && pCatId === idLower) ||
          (slugLower && (pCatSlug === slugLower || pCatId === slugLower)) ||
          (nameLower && pCatName === nameLower)
        );
      });
      if (itemMatches.length > 0) {
        return itemMatches.map((p: any, i: number) => mapToDealProduct(p, i, isBangla));
      }
    }

    let rawItems: any[] = [];

    if (targetVertical === 'pharmacy') {
      if (fallbackCatalog && Array.isArray(fallbackCatalog) && fallbackCatalog.length > 0) {
        const keywords = nameLower
          .split(/[\s,&/]+/)
          .filter((w: string) => w.length >= 3);
        const catalogMatches = fallbackCatalog.filter((prod: any) => {
          const catStr = String(
            `${prod?.categoryName || ''} ${prod?.categorySlug || ''} ${prod?.therapeuticGroup || ''}`
          ).toLowerCase();
          const titleStr = String(prod?.name || prod?.title || prod?.defaultTitle || '').toLowerCase();
          return keywords.some(
            (kw: string) => catStr.includes(kw) || titleStr.includes(kw)
          );
        });
        if (catalogMatches.length >= 2) {
          rawItems = catalogMatches;
        }
      }

      if (rawItems.length === 0) {
        if (fullKey.includes('baby') || fullKey.includes('mother') || fullKey.includes('diaper') || fullKey.includes('mom')) {
          rawItems = homeData?.motherBaby || pharmacySections[1]?.products || [];
        } else if (fullKey.includes('device') || fullKey.includes('equip') || fullKey.includes('monitor') || fullKey.includes('bp') || fullKey.includes('diabet')) {
          rawItems = homeData?.medicalDevices || pharmacySections[2]?.products || [];
        } else if (fullKey.includes('vitamin') || fullKey.includes('nutri') || fullKey.includes('supplement') || fullKey.includes('protein')) {
          rawItems = homeData?.healthNutrition || pharmacySections[3]?.products || [];
        } else if (fullKey.includes('med') || fullKey.includes('otc') || fullKey.includes('tablet') || fullKey.includes('pain') || fullKey.includes('fever')) {
          rawItems = homeData?.everydayMedicines || pharmacySections[0]?.products || [];
        } else {
          const catIdx = categoriesList.findIndex((c) => c.id === selectedCategory);
          const pharmacyBuckets = [
            homeData?.everydayMedicines || pharmacySections[0]?.products,
            homeData?.motherBaby || pharmacySections[1]?.products,
            homeData?.medicalDevices || pharmacySections[2]?.products,
            homeData?.healthNutrition || pharmacySections[3]?.products,
          ].filter((arr) => Array.isArray(arr) && arr.length > 0);
          rawItems =
            pharmacyBuckets[Math.abs(catIdx >= 0 ? catIdx : 0) % Math.max(pharmacyBuckets.length, 1)] ||
            defaultVerticalFallback;
        }
      }
    } else if (targetVertical === 'grocery') {
      // Match against live groceryCatalog items first if available
      if (fallbackCatalog && Array.isArray(fallbackCatalog) && fallbackCatalog.length > 0) {
        const keywords = nameLower
          .split(/[\s,&/]+/)
          .filter((w: string) => w.length >= 3);
        const catalogMatches = fallbackCatalog.filter((prod: any) => {
          const catStr = String(
            typeof prod?.category === 'object'
              ? `${prod.category?.name || ''} ${prod.category?.slug || ''}`
              : prod?.category || prod?.categoryName || ''
          ).toLowerCase();
          const titleStr = String(prod?.name || prod?.title || '').toLowerCase();
          return keywords.some(
            (kw: string) => catStr.includes(kw) || titleStr.includes(kw)
          );
        });
        if (catalogMatches.length >= 2) {
          rawItems = catalogMatches;
        }
      }

      if (rawItems.length === 0) {
        if (fullKey.includes('veg') || fullKey.includes('fruit') || fullKey.includes('produce') || fullKey.includes('fresh')) {
          rawItems = homeData?.freshProduce || homeData?.freshPicks || groceryData?.freshPicks || [];
        } else if (fullKey.includes('fish') || fullKey.includes('meat') || fullKey.includes('chicken')) {
          rawItems = homeData?.meatFish || groceryData?.dailyEssentials || [];
        } else if (fullKey.includes('dairy') || fullKey.includes('milk') || fullKey.includes('egg') || fullKey.includes('bak')) {
          rawItems = homeData?.dairyBakery || homeData?.todayFeatured || groceryData?.todaysFeatured || [];
        } else if (fullKey.includes('snack') || fullKey.includes('noodle') || fullKey.includes('tea') || fullKey.includes('bev') || fullKey.includes('drink')) {
          rawItems = homeData?.snacksNoodles || homeData?.snacksBeverages || groceryData?.snacksNoodles || [];
        } else if (fullKey.includes('clean') || fullKey.includes('house') || fullKey.includes('care') || fullKey.includes('unilever')) {
          rawItems = homeData?.cleaning || homeData?.unileverWeek || groceryData?.unileverWeek || [];
        } else if (fullKey.includes('atta') || fullKey.includes('rice') || fullKey.includes('oil') || fullKey.includes('spice') || fullKey.includes('cook') || fullKey.includes('staple')) {
          rawItems = homeData?.staples || homeData?.dailyEssentials || groceryData?.dailyEssentials || [];
        } else {
          const catIdx = categoriesList.findIndex((c) => c.id === selectedCategory);
          const groceryBuckets = [
            homeData?.freshProduce || groceryData?.freshPicks,
            homeData?.staples || groceryData?.dailyEssentials,
            homeData?.snacksNoodles || groceryData?.snacksNoodles,
            homeData?.unileverWeek || groceryData?.unileverWeek,
            homeData?.hotTrending || groceryData?.hotTrending,
            homeData?.todayFeatured || groceryData?.todaysFeatured,
          ].filter((arr) => Array.isArray(arr) && arr.length > 0);
          rawItems =
            groceryBuckets[Math.abs(catIdx >= 0 ? catIdx : 0) % Math.max(groceryBuckets.length, 1)] ||
            defaultVerticalFallback;
        }
      }
    } else {
      // Ecommerce category matching
      if (fullKey.includes('tech') || fullKey.includes('gadget') || fullKey.includes('electronic')) {
        rawItems =
          homeData?.gadgets && homeData.gadgets.length > 0
            ? homeData.gadgets
            : ecommerceData?.smartElectronics || [];
      } else if (fullKey.includes('women')) {
        rawItems =
          homeData?.fashion && homeData.fashion.length > 0
            ? [...homeData.fashion].reverse()
            : [...(ecommerceData?.trendyFashion || [])].reverse();
      } else if (fullKey.includes('men') || fullKey.includes('cloth') || fullKey.includes('apparel')) {
        rawItems =
          homeData?.fashion && homeData.fashion.length > 0
            ? homeData.fashion
            : ecommerceData?.trendyFashion || [];
      } else if (fullKey.includes('shoe') || fullKey.includes('footwear')) {
        rawItems =
          homeData?.newArrivals && homeData.newArrivals.length > 0
            ? homeData.newArrivals
            : ecommerceData?.newArrivals || [];
      } else if (fullKey.includes('watch') || fullKey.includes('bag') || fullKey.includes('access')) {
        rawItems =
          homeData?.accessories && homeData.accessories.length > 0
            ? homeData.accessories
            : ecommerceData?.watchesAccessories || [];
      } else if (fullKey.includes('beauty') || fullKey.includes('care') || fullKey.includes('cosmetic')) {
        rawItems =
          homeData?.beauty && homeData.beauty.length > 0
            ? homeData.beauty
            : ecommerceData?.beautyCosmetics || [];
      } else if (fullKey.includes('decor') || fullKey.includes('home') || fullKey.includes('appliance')) {
        rawItems =
          homeData?.homeDecoration && homeData.homeDecoration.length > 0
            ? homeData.homeDecoration
            : ecommerceData?.homeDecor || [];
      } else if (fullKey.includes('flash') || fullKey.includes('deal')) {
        rawItems =
          homeData?.flashDeals?.items && homeData.flashDeals.items.length > 0
            ? homeData.flashDeals.items
            : ecommerceData?.bestSellers || [];
      } else {
        const catIdx = categoriesList.findIndex((c) => c.id === selectedCategory);
        const catalogs = [
          ecommerceData?.trendyFashion,
          ecommerceData?.newArrivals,
          ecommerceData?.smartElectronics,
          ecommerceData?.watchesAccessories,
          ecommerceData?.beautyCosmetics,
          ecommerceData?.homeDecor,
          ecommerceData?.bestSellers,
        ];
        rawItems = catalogs[Math.abs(catIdx >= 0 ? catIdx : 0) % catalogs.length] || ecommerceData?.bestSellers || [];
      }
    }

    if (rawItems && rawItems.length > 0) {
      return rawItems.map((p: any, i: number) => mapToDealProduct(p, i, isBangla));
    }

    return defaultVerticalFallback.map((p: any, i: number) =>
      mapToDealProduct(p, i, isBangla)
    );
  }, [selectedCategory, categoriesList, categories, fallbackCatalog, targetVertical, homeData, items, isBangla]);

  const handleAddToCart = (e: any, prod: DealProductItem) => {
    e.stopPropagation();
    const variants = extractProductVariants(prod);
    if (variants.length > 1 && getQty(prod.id) === 0) {
      openVariantPicker({
        product: prod,
        title: prod.name,
        basePrice: prod.salePriceNumber || 0,
        imageUrl: prod.image,
        accentColor,
        variants,
        onConfirm: (selected) => {
          cartStore.addItem({
            id: prod.id,
            name: `${prod.name} (${selected.label})`,
            price: selected.price ?? (prod.salePriceNumber || 0),
            image: prod.image,
            category: targetVertical,
            selectedSize: selected.size,
            selectedColor: selected.color,
          });
        },
      });
      return;
    }

    const pageX = e?.nativeEvent?.pageX || 100;
    const pageY = e?.nativeEvent?.pageY || 200;
    triggerFlyToCart({
      startX: pageX - 18,
      startY: pageY - 18,
      imageUrl: prod.image,
      onComplete: () => {
        cartStore.addItem({
          id: prod.id,
          name: prod.name,
          price: prod.salePriceNumber || 0,
          image: prod.image,
          category: targetVertical,
        });
      },
    });
    setAddedId(prod.id);
    setTimeout(() => {
      setAddedId(null);
    }, 1200);
  };

  const handleCardPress = (prod: DealProductItem) => {
    openProductDetails({
      id: prod.id,
      title: prod.name,
      brand: prod.brand,
      price: prod.salePrice,
      oldPrice: prod.originalPrice,
      imageUrl: prod.image,
      weight: prod.unit,
      discountBadge: prod.badge,
    });
  };

  const handleSeeAllTabProducts = () => {
    const activeCatObj = categoriesList.find((c) => c.id === selectedCategory);
    setActiveCategory(targetVertical);
    setActiveSubCategory(activeCatObj?.name || null);
    try {
      rootNavigate('CategoriesTab', { onlyProducts: true });
    } catch (e) {}
  };

  return (
    <View style={styles.sectionContainer}>
      {/* 1. Brand-Colored Header Banner */}
      <View style={[styles.redBanner, { backgroundColor: accentColor }]}>
        {/* Header Title + Countdown Timer Row */}
        <View style={styles.headerRow}>
          <Text style={styles.headerTitle}>
            {title || 'Weekday Deals!!!'}
          </Text>

          <View style={styles.timerRow}>
            {/* Days */}
            {!hideDays ? (
              <View style={styles.timerBox}>
                <Text style={styles.timerNum}>
                  {String(timeLeft.days).padStart(2, '0')}
                </Text>
                <Text style={styles.timerLabel}>D</Text>
              </View>
            ) : null}

            {/* Hours */}
            <View style={styles.timerBox}>
              <Text style={styles.timerNum}>
                {String(timeLeft.hours).padStart(2, '0')}
              </Text>
              <Text style={styles.timerLabel}>H</Text>
            </View>

            {/* Minutes */}
            <View style={styles.timerBox}>
              <Text style={styles.timerNum}>
                {String(timeLeft.minutes).padStart(2, '0')}
              </Text>
              <Text style={styles.timerLabel}>M</Text>
            </View>

            {/* Seconds */}
            <View style={styles.timerBox}>
              <Text style={styles.timerNum}>
                {String(timeLeft.seconds).padStart(2, '0')}
              </Text>
              <Text style={styles.timerLabel}>S</Text>
            </View>
          </View>
        </View>

        {/* Real Category Filter Pills (Yellow when active, White when inactive) */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.pillsScroll}
        >
          {categoriesList.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            return (
              <TouchableOpacity
                key={cat.id}
                activeOpacity={0.85}
                onPress={() => setSelectedCategory(cat.id)}
                style={[
                  styles.pill,
                  {
                    backgroundColor: isSelected ? '#FACC15' : '#FFFFFF',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.pillText,
                    {
                      fontWeight: isSelected ? '700' : '600',
                      color: '#000000',
                    },
                  ]}
                >
                  {isBangla && cat.nameBn ? cat.nameBn : cat.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* 2. Real Product Cards Carousel - Overlapping the Red Banner */}
      <View style={styles.cardsWrapper}>
        <ScrollView
          ref={cardsScrollRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          decelerationRate="fast"
          contentContainerStyle={styles.cardsScroll}
        >
          {activeProducts.map((prod) => {
            const isAdded = addedId === prod.id;

            return (
              <TouchableOpacity
                key={prod.id}
                activeOpacity={0.9}
                onPress={() => handleCardPress(prod)}
                style={[
                  styles.card,
                  {
                    width: cardWidth,
                    backgroundColor: isDarkMode ? '#1E293B' : '#FFFFFF',
                    borderColor: isDarkMode ? '#334155' : '#E5E7EB',
                  },
                ]}
              >
                {/* 1. Full-Width Image at top (Zero space on top, left & right, radius on top corners) */}
                <View style={styles.imageWrapper}>
                  <View style={styles.imageContainer}>
                    {prod.image ? (
                      <Image
                        source={{ uri: prod.image }}
                        style={styles.productImage}
                        resizeMode="cover"
                      />
                    ) : (
                      <View style={styles.placeholderContainer}>
                        <Ionicons
                          name="bag-outline"
                          size={28}
                          color={isDarkMode ? '#64748B' : '#9CA3AF'}
                        />
                      </View>
                    )}

                    {/* Swallowtail Ribbon Discount Badge (Top Left) */}
                    {prod.discountAmount ? (
                      <SwallowtailRibbon amount={prod.discountAmount} color={accentColor} />
                    ) : null}

                    {/* Orange Badge (Top Right e.g. "Most Picked") */}
                    {showCardBadge && prod.badge ? (
                      <View style={styles.badgeContainer}>
                        <Text style={styles.badgeText}>{prod.badge}</Text>
                      </View>
                    ) : null}
                  </View>

                  {/* Floating Circular Add Button (+) / Cart Stepper (- qty +) */}
                  <CardCartStepper
                    quantity={getQty(prod.id)}
                    accentColor={accentColor}
                    onAdd={(e) => handleAddToCart(e, prod)}
                    onDecrement={() => decrement(prod.id)}
                    outOfStock={isProductOutOfStock(prod)}
                    isBangla={isBangla}
                    style={{ position: 'absolute', bottom: -8, right: 8 }}
                  />
                </View>

                {/* 2. Card Content Body */}
                <View style={styles.cardBody}>
                  {/* Product Title (2 Lines) */}
                  <Text
                    numberOfLines={2}
                    style={[
                      styles.productTitle,
                      { color: isDarkMode ? '#F8FAFC' : '#111827' },
                    ]}
                  >
                    {prod.name}
                  </Text>

                  {/* Price Row: Old price on left, bold sale price on right */}
                  <View style={styles.priceRow}>
                    {prod.originalPrice ? (
                      <Text
                        style={[
                          styles.oldPriceText,
                          { color: isDarkMode ? '#64748B' : '#9CA3AF' },
                        ]}
                      >
                        {prod.originalPrice}
                      </Text>
                    ) : null}
                    <Text style={[styles.salePriceText, { color: accentColor }]}>{prod.salePrice}</Text>
                  </View>
                </View>
              </TouchableOpacity>
            );
          })}

          {/* End-of-Scroll See All Card for Active Tab */}
          <TouchableOpacity
            activeOpacity={0.88}
            onPress={handleSeeAllTabProducts}
            style={[
              styles.card,
              {
                width: cardWidth,
                backgroundColor: isDarkMode ? '#1E293B' : '#FFFFFF',
                borderColor: isDarkMode ? '#334155' : '#E5E7EB',
                justifyContent: 'center',
                alignItems: 'center',
                paddingHorizontal: 12,
              },
            ]}
          >
            <View
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor: `${accentColor}15`,
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 10,
              }}
            >
              <Ionicons name="arrow-forward" size={22} color={accentColor} />
            </View>
            <Text
              style={{
                color: accentColor,
                fontSize: 14,
                fontWeight: '800',
                textAlign: 'center',
              }}
            >
              {isBangla ? 'সব দেখুন' : 'See All'}
            </Text>
            <Text
              numberOfLines={2}
              style={{
                color: isDarkMode ? '#94A3B8' : '#64748B',
                fontSize: 11,
                fontWeight: '600',
                textAlign: 'center',
                marginTop: 4,
              }}
            >
              {(() => {
                const activeCatObj = categoriesList.find((c) => c.id === selectedCategory);
                return activeCatObj
                  ? isBangla && activeCatObj.nameBn
                    ? activeCatObj.nameBn
                    : activeCatObj.name
                  : isBangla
                  ? 'সকল পণ্য'
                  : 'Products';
              })()}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  sectionContainer: {
    width: '100%',
    marginBottom: 20,
  },
  redBanner: {
    width: '100%',
    backgroundColor: '#EA382E',
    paddingTop: 12,
    paddingBottom: 68,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    marginBottom: 12,
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
    fontStyle: 'italic',
    letterSpacing: -0.3,
  },
  timerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3.5,
  },
  timerBox: {
    width: 33,
    height: 36,
    backgroundColor: '#FFFFFF',
    borderRadius: 5,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 0.5,
    borderColor: '#E2E8F0',
  },
  timerNum: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F172A',
    lineHeight: 15,
  },
  timerLabel: {
    fontSize: 6.5,
    fontWeight: '700',
    color: '#64748B',
    letterSpacing: 0.2,
    textTransform: 'uppercase',
  },
  timerLeftText: {
    fontSize: 13,
    fontWeight: '800',
    fontStyle: 'italic',
    color: '#0F172A',
  },
  pillsScroll: {
    paddingHorizontal: 12,
    gap: 8,
  },
  pill: {
    height: 34,
    paddingHorizontal: 16,
    borderRadius: 17,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 1,
  },
  pillText: {
    fontSize: 13,
  },
  cardsWrapper: {
    marginTop: -54,
    width: '100%',
  },
  cardsScroll: {
    paddingHorizontal: 12,
    gap: 10,
    paddingBottom: 8,
  },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 0,
    paddingTop: 0,
    paddingBottom: 6,
    overflow: 'hidden',
    justifyContent: 'space-between',
    minHeight: 205,
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2.5,
  },
  imageWrapper: {
    width: '100%',
    position: 'relative',
  },
  ribbonContainer: {
    position: 'absolute',
    top: 0,
    left: 8,
    width: 34,
    height: 40,
    zIndex: 15,
  },
  ribbonTextContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 3,
  },
  ribbonAmountText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontWeight: '900',
    textAlign: 'center',
    lineHeight: 12,
  },
  ribbonOffText: {
    color: '#FFFFFF',
    fontSize: 7.5,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: 0.4,
  },
  badgeContainer: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#F97316',
    borderRadius: 4,
    paddingHorizontal: 5,
    paddingVertical: 2,
    zIndex: 10,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '700',
  },
  imageContainer: {
    width: '100%',
    height: 125,
    position: 'relative',
    borderTopLeftRadius: 13,
    borderTopRightRadius: 13,
    overflow: 'hidden',
    backgroundColor: '#F8FAFC',
  },
  productImage: {
    width: '100%',
    height: '100%',
    borderTopLeftRadius: 13,
    borderTopRightRadius: 13,
  },
  placeholderContainer: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
  },
  floatingAddBtn: {
    position: 'absolute',
    bottom: -13,
    right: 8,
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1.5 },
    shadowOpacity: 0.12,
    shadowRadius: 3,
    elevation: 3,
    zIndex: 20,
  },
  cardBody: {
    paddingHorizontal: 8,
    paddingTop: 10,
    paddingBottom: 2,
    flex: 1,
    justifyContent: 'space-between',
  },
  unitText: {
    fontSize: 11,
    fontStyle: 'italic',
    textAlign: 'center',
    marginBottom: 3,
  },
  productTitle: {
    fontSize: 11.5,
    fontWeight: '600',
    lineHeight: 14,
    textAlign: 'center',
    marginBottom: 4,
    minHeight: 28,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    gap: 6,
  },
  oldPriceText: {
    fontSize: 11.5,
    textDecorationLine: 'line-through',
    fontWeight: '500',
  },
  salePriceText: {
    color: '#DC2626',
    fontSize: 14.5,
    fontWeight: '800',
  },
});
