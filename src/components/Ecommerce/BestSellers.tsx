import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  TouchableOpacity,
  Image,
  useWindowDimensions,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { rootNavigate } from '../../navigation/navigationRef';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { useProduct } from '../../context/ProductContext';
import { useCategory } from '../../context/CategoryContext';
import { useScrollNotifier } from '../../context/ScrollContext';
import { useFlyToCart } from '../../context/FlyToCartContext';
import { cartStore } from '../../store/cartStore';
import { AppText as Text } from '../common/AppText';
import { DiscountRibbonBadge } from '../common/DiscountRibbonBadge';
import { useWishlist } from '../../hooks/useWishlist';
import { ecommerceData } from '../../data/productsData';
import { mapRetailProduct } from '../../api/services/retail.service';

export interface BestSellerProductItem {
  id: string;
  brand: string;
  title: string;
  imageUrl: string;
  oldPrice: string;
  price: string;
  rating: number;
  reviewsCount: number;
  discount: string;
  description: string;
  titleBn?: string;
}

interface BestSellersProps {
  items?: any[];
  title?: string;
  onViewAllPress?: () => void;
  onQuickAddPress?: (item: BestSellerProductItem) => void;
}

export const BestSellers: React.FC<BestSellersProps> = ({
  items,
  title,
  onViewAllPress,
}) => {
  const { setActiveCategory, setActiveSubCategory } = useCategory();
  const { isDarkMode } = useTheme();
  const { width } = useWindowDimensions();
  const { t, isBangla } = useLanguage();
  const { openProductDetails } = useProduct();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { triggerFlyToCart } = useFlyToCart();

  const [visibleCount, setVisibleCount] = useState<number>(4);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);
  const sectionLayoutRef = useRef<{ y: number; height: number }>({ y: 0, height: 0 });
  const { registerListener } = useScrollNotifier();

  const displayProducts: BestSellerProductItem[] =
    items && Array.isArray(items) && items.length > 0
      ? items.map((prod) => {
          const norm = mapRetailProduct(prod);
          return {
            id: norm.id,
            brand: norm.brand,
            title: isBangla && norm.titleBn ? norm.titleBn : norm.title,
            imageUrl: norm.imageUrl,
            oldPrice: norm.oldPrice,
            price: norm.price,
            rating: norm.rating,
            reviewsCount: norm.reviewsCount,
            discount: norm.discount,
            description: norm.description || norm.title,
          };
        })
      : (ecommerceData?.bestSellers || []);

  useEffect(() => {
    const unregister = registerListener((scrollY, viewportHeight) => {
      if (visibleCount >= displayProducts.length || isLoadingMore) return;
      const { y, height } = sectionLayoutRef.current;
      if (y === 0) return;

      if (scrollY + viewportHeight >= y + height - 200) {
        setIsLoadingMore(true);
        setTimeout(() => {
          setVisibleCount((prev) => Math.min(prev + 4, displayProducts.length));
          setIsLoadingMore(false);
        }, 250);
      }
    });

    return unregister;
  }, [displayProducts.length, visibleCount, isLoadingMore, registerListener]);

  const displayedItems = displayProducts.slice(0, visibleCount);

  const handleViewAll = () => {
    if (onViewAllPress) {
      onViewAllPress();
    }
    setActiveCategory('ecommerce');
    setActiveSubCategory(null);
    try {
      rootNavigate('CategoriesTab');
    } catch (e) {}
  };

  return (
    <View
      onLayout={(e) => {
        sectionLayoutRef.current = {
          y: e.nativeEvent.layout.y,
          height: e.nativeEvent.layout.height,
        };
      }}
      className="mb-11"
    >
      {/* Section Header */}
      <View className="mx-4 mb-4">
        <View className="flex-row items-start justify-between gap-2">
          {/* Left Title Column */}
          <View className="flex-1 flex-shrink pr-1">
            <View className="flex-row items-center gap-2">
              <View className="w-7 h-7 rounded-lg bg-amber-500/10 items-center justify-center">
                <Ionicons name="flame-outline" size={16} color="#F59E0B" />
              </View>
              <Text
                className={`text-base sm:text-lg font-black tracking-tight ${
                  isDarkMode ? 'text-slate-50' : 'text-slate-900'
                }`}
              >
                {title || t('bestSellersTitle')}
              </Text>
            </View>
          </View>

          {/* Right Action Controls */}
          <View className="flex-row items-center gap-1.5 shrink-0 self-end">
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={handleViewAll}
              className="flex-row items-center gap-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-1.5 rounded-full shadow-xs shrink-0 cursor-pointer"
            >
              <Text className={`text-xs font-bold ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>{t('viewAll')}</Text>
              <Ionicons name="chevron-forward" size={14} color={isDarkMode ? '#CBD5E1' : '#0F172A'} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Subtitle below */}
        <Text
          className={`text-xs font-medium leading-5 mt-1.5 ${
            isDarkMode ? 'text-slate-400' : 'text-slate-500'
          }`}
        >
          {t('bestSellersSub')}
        </Text>
      </View>

      {/* 2-Column Vertical Grid of Cards */}
      {displayedItems.length > 0 ? (
        <View className="mx-4 flex-row flex-wrap justify-between gap-y-3.5">
          {displayedItems.map((item) => {
            const isFav = isWishlisted(item.id);
            return (
              <TouchableOpacity
                key={item.id}
                activeOpacity={0.9}
                onPress={() =>
                  openProductDetails({
                    id: item.id,
                    title: item.title,
                    brand: item.brand,
                    price: item.price,
                    oldPrice: item.oldPrice,
                    imageUrl: item.imageUrl,
                    rating: item.rating,
                    reviewsCount: item.reviewsCount,
                    discountBadge: item.discount ? `${item.discount} OFF` : undefined,
                    description: item.description,
                  })
                }
                style={{ width: '48.5%', borderRadius: 14 }}
                className={`border overflow-hidden shadow-xs justify-between ${
                  isDarkMode
                    ? 'bg-slate-800 border-slate-700'
                    : 'bg-white border-slate-200'
                }`}
              >
                {/* Product Image Box */}
                <View
                  style={{ borderTopLeftRadius: 14, borderTopRightRadius: 14 }}
                  className="w-full h-[150px] bg-slate-100 dark:bg-slate-900 overflow-hidden relative items-center justify-center"
                >
                  {/* Red Discount Ribbon Badge */}
                  {item.discount ? (
                    <View className="absolute top-0 left-2.5 z-10">
                      <DiscountRibbonBadge discountText={`${item.discount} OFF`} />
                    </View>
                  ) : null}

                  {/* Favorite Heart Button */}
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() =>
                      toggleWishlist({
                        id: item.id,
                        title: item.title,
                        price: item.price,
                        image: item.imageUrl,
                      })
                    }
                    className="absolute top-2 right-2 w-8 h-8 rounded-full bg-white/90 dark:bg-slate-800/90 items-center justify-center z-10 shadow-xs"
                  >
                    <Ionicons
                      name={isFav ? 'heart' : 'heart-outline'}
                      size={16}
                      color={isFav ? '#EF4444' : '#64748B'}
                    />
                  </TouchableOpacity>

                  <Image
                    source={{ uri: item.imageUrl }}
                    style={{ width: '100%', height: '100%' }}
                    className="w-full h-full"
                    resizeMode="cover"
                  />
                </View>

                {/* Card Meta & Info */}
                <View className="p-3 pt-2.5 pb-3 justify-between flex-1">
                  <View>
                    <View className="flex-row items-center justify-between mb-0.5">
                      <Text
                        className="text-[10px] font-extrabold text-slate-400 tracking-wider uppercase flex-1 mr-1"
                        numberOfLines={1}
                      >
                        {item.brand}
                      </Text>
                    </View>

                    <Text
                      className={`text-xs sm:text-sm font-extrabold mb-1.5 ${
                        isDarkMode ? 'text-slate-50' : 'text-slate-900'
                      }`}
                      numberOfLines={2}
                    >
                      {item.title}
                    </Text>

                    <View className="flex-row items-center mb-2">
                      <Ionicons name="star" size={11} color="#F59E0B" />
                      <Text className="text-[11px] font-bold text-slate-700 dark:text-slate-300 ml-1">
                        {item.rating || 4.8}
                      </Text>
                      <Text className="text-[11px] font-semibold text-slate-400 ml-1">
                        ({item.reviewsCount || 12})
                      </Text>
                    </View>
                  </View>

                  <View className="flex-row items-center justify-between pt-1">
                    <View className="justify-center">
                      {item.oldPrice ? (
                        <Text className="text-[10px] font-semibold text-slate-400 line-through">
                          {item.oldPrice}
                        </Text>
                      ) : null}
                      <Text
                        className={`text-sm sm:text-base font-black tracking-tight ${
                          isDarkMode ? 'text-slate-50' : 'text-slate-900'
                        }`}
                      >
                        {item.price}
                      </Text>
                    </View>

                    <TouchableOpacity
                      activeOpacity={0.85}
                      onPress={(e) => {
                        const pageX = e.nativeEvent.pageX || 100;
                        const pageY = e.nativeEvent.pageY || 200;
                        triggerFlyToCart({
                          startX: pageX - 18,
                          startY: pageY - 18,
                          imageUrl: item.imageUrl,
                          onComplete: () => {
                            cartStore.addItem({
                              id: item.id,
                              name: item.title,
                              price: parseFloat(String(item.price).replace(/[^0-9.]/g, '')) || 100,
                              image: item.imageUrl,
                            });
                          },
                        });
                      }}
                      className="w-8 h-8 rounded-full bg-blue-600 items-center justify-center shadow-xs"
                    >
                      <Ionicons name="cart-outline" size={16} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      ) : (
        <View
          className={`mx-4 p-6 rounded-2xl border items-center justify-center ${
            isDarkMode ? 'bg-slate-900/60 border-slate-800' : 'bg-slate-50 border-slate-200'
          }`}
        >
          <Ionicons
            name="flame-outline"
            size={36}
            color={isDarkMode ? '#64748B' : '#94A3B8'}
          />
          <Text
            className={`text-sm font-bold mt-2 text-center ${
              isDarkMode ? 'text-slate-300' : 'text-slate-700'
            }`}
          >
            {isBangla ? 'শীঘ্রই সেরা বিক্রিত পণ্যগুলো প্রদর্শিত হবে' : 'Best sellers coming soon'}
          </Text>
          <Text
            className={`text-xs mt-1 text-center ${
              isDarkMode ? 'text-slate-500' : 'text-slate-400'
            }`}
          >
            {isBangla ? 'লাইভ ক্যাটালগ সিঙ্ক সম্পন্ন' : 'Live catalog sync active'}
          </Text>
        </View>
      )}

      {/* Auto-Load Spinner or View More Trigger */}
      {visibleCount < displayProducts.length && (
        <View className="mt-4 px-4 items-center justify-center">
          {isLoadingMore ? (
            <View className="py-2 flex-row items-center gap-2">
              <ActivityIndicator size="small" color="#F59E0B" />
              <Text className="text-xs font-semibold text-slate-400">
                {isBangla ? 'আরও পণ্য লোড হচ্ছে...' : 'Loading more products...'}
              </Text>
            </View>
          ) : (
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => {
                setIsLoadingMore(true);
                setTimeout(() => {
                  setVisibleCount((prev) => Math.min(prev + 4, displayProducts.length));
                  setIsLoadingMore(false);
                }, 250);
              }}
              className={`py-2 px-5 rounded-full border shadow-xs flex-row items-center gap-1.5 ${
                isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
              }`}
            >
              <Text className={`text-xs font-bold ${isDarkMode ? 'text-slate-200' : 'text-slate-800'}`}>
                {isBangla ? 'আরও দেখুন' : 'View More'}
              </Text>
              <Ionicons name="chevron-down" size={14} color={isDarkMode ? '#CBD5E1' : '#475569'} />
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
};
