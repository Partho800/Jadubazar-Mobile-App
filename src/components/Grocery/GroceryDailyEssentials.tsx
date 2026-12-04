import React, { useRef, useState, useEffect } from 'react';
import {
  View,
  TouchableOpacity,
  Image,
  useWindowDimensions,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { useProduct } from '../../context/ProductContext';
import { useScrollNotifier } from '../../context/ScrollContext';
import { useFlyToCart } from '../../context/FlyToCartContext';
import { cartStore } from '../../store/cartStore';
import { useWishlist } from '../../hooks/useWishlist';
import { AppText as Text } from '../common/AppText';
import { DiscountRibbonBadge } from '../common/DiscountRibbonBadge';
import { useCartQuantities } from '../../hooks/useCartQuantities';
import { CardCartStepper } from '../common/CardCartStepper';
import { formatAmount } from '../../utils/formatPrice';
import { isProductOutOfStock } from '../../utils/stock';

export interface WeightVariant {
  weight: string;
  price: number;
  oldPrice?: number;
}

export interface DailyEssentialsProduct {
  id: string;
  brand: string;
  title: string;
  imageUrl: string;
  discountText?: string;
  weight: string;
  rating: number;
  reviewsCount: number;
  oldPrice?: any;
  price: any;
  variants?: WeightVariant[];
}

interface GroceryDailyEssentialsProps {
  onAddToCart?: (product: DailyEssentialsProduct) => void;
  onViewAllPress?: () => void;
  products?: DailyEssentialsProduct[];
}

export const GroceryDailyEssentials: React.FC<GroceryDailyEssentialsProps> = ({
  onAddToCart,
  onViewAllPress,
  products,
}) => {
  const { isDarkMode } = useTheme();
  const { t } = useLanguage();
  const { width } = useWindowDimensions();
  const { openProductDetails } = useProduct();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { triggerFlyToCart } = useFlyToCart();
  const { getQty, decrement } = useCartQuantities();
  const { registerListener } = useScrollNotifier();

  const [openDropdownId, setOpenDropdownId] = useState<string | null>(null);
  const [selectedVariants, setSelectedVariants] = useState<Record<string, WeightVariant>>({});
  const [visibleCount, setVisibleCount] = useState<number>(4);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);
  const sectionLayoutRef = useRef<{ y: number; height: number }>({ y: 0, height: 0 });

  const productList: DailyEssentialsProduct[] = Array.isArray(products) ? products : [];

  useEffect(() => {
    const unregister = registerListener((scrollY, viewportHeight) => {
      if (visibleCount >= productList.length || isLoadingMore) return;
      const { y, height } = sectionLayoutRef.current;
      if (y === 0) return;

      if (scrollY + viewportHeight >= y + height - 200) {
        setIsLoadingMore(true);
        setTimeout(() => {
          setVisibleCount((prev) => Math.min(prev + 4, productList.length));
          setIsLoadingMore(false);
        }, 250);
      }
    });

    return unregister;
  }, [productList.length, visibleCount, isLoadingMore, registerListener]);

  if (productList.length === 0) {
    return null;
  }

  const displayedItems = productList.slice(0, visibleCount);

  return (
    <View
      onLayout={(e) => {
        sectionLayoutRef.current = {
          y: e.nativeEvent.layout.y,
          height: e.nativeEvent.layout.height,
        };
      }}
      className="my-6 w-full relative"
    >
      {/* Backdrop Overlay to Close Dropdown on Outside Tap */}
      {openDropdownId ? (
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => setOpenDropdownId(null)}
          style={{
            position: 'absolute',
            top: -1000,
            left: -1000,
            right: -1000,
            bottom: -1000,
            zIndex: 20,
            backgroundColor: 'transparent',
          }}
        />
      ) : null}

      {/* 1. Header Row - Strictly 1 Line Layout */}
      <View className="flex-row items-start justify-between px-4 mb-2 gap-1.5 w-full">
        {/* Left Side: Bag Icon + Title + Count Badge */}
        <View className="flex-1 min-w-0 shrink">
          <View className="flex-row items-center gap-2 min-w-0 shrink">
            <View className="w-8 h-8 rounded-xl bg-amber-100 dark:bg-amber-950 items-center justify-center shrink-0">
              <Ionicons name="basket-outline" size={18} color="#D97706" />
            </View>
            <Text
              numberOfLines={1}
              className={`text-base sm:text-xl font-black tracking-tight shrink min-w-0 ${
                isDarkMode ? 'text-slate-50' : 'text-slate-900'
              }`}
            >
              {t('dailyEssentialsTitle')}
            </Text>
          </View>
          <Text
            numberOfLines={1}
            className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-1 pl-10"
          >
            {t('dailyEssentialsSub')}
          </Text>
        </View>

        {/* Right Side: View All Button */}
        <View className="flex-row items-center shrink-0 pt-0.5">
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={onViewAllPress}
            className={`flex-row items-center px-2.5 sm:px-3.5 py-1.5 rounded-full border shadow-xs gap-1 ${
              isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
            }`}
          >
            <Text
              numberOfLines={1}
              className={`text-[11px] sm:text-xs font-bold ${
                isDarkMode ? 'text-slate-100' : 'text-slate-800'
              }`}
            >
              {t('viewAllBtn')}
            </Text>
            <Ionicons
              name="chevron-forward"
              size={12}
              color={isDarkMode ? '#94A3B8' : '#475569'}
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* 2. 2-Column Vertical Grid of Cards (necha nech) */}
      <View className="mx-4 flex-row flex-wrap justify-between gap-y-3.5">
        {displayedItems.map((item) => {
          const currentVariant = selectedVariants[item.id] || {
            weight: item.weight,
            price: item.price,
            oldPrice: item.oldPrice,
          };
          const isOpen = openDropdownId === item.id;

          const activeDiscountText =
            currentVariant.oldPrice && currentVariant.oldPrice > currentVariant.price
              ? `৳${formatAmount(currentVariant.oldPrice - currentVariant.price)} OFF`
              : item.discountText;

          return (
            <TouchableOpacity
              key={item.id}
              activeOpacity={0.9}
              onPress={() =>
                openProductDetails({
                  id: item.id,
                  title: item.title,
                  brand: item.brand,
                  category: 'GROCERY',
                  price: `৳${formatAmount(currentVariant.price)}`,
                  oldPrice: currentVariant.oldPrice ? `৳${formatAmount(currentVariant.oldPrice)}` : undefined,
                  imageUrl: item.imageUrl,
                  rating: item.rating,
                  reviewsCount: item.reviewsCount,
                  discountBadge: activeDiscountText,
                  weight: currentVariant.weight,
                })
              }
              style={{ width: '48.5%', borderRadius: 14 }}
              className={`border overflow-hidden shadow-xs justify-between relative ${
                isDarkMode
                  ? 'bg-slate-950 border-slate-800'
                  : 'bg-white border-slate-200/90'
              }`}
            >
              {/* Product Image Box */}
              <View className="w-full h-[155px] bg-slate-50 dark:bg-slate-900 relative items-center justify-center overflow-hidden">
                {/* Optional Discount Ribbon Badge */}
                {activeDiscountText ? (
                  <View className="absolute top-0 left-2.5 z-10">
                    <DiscountRibbonBadge discountText={activeDiscountText} />
                  </View>
                ) : null}

                {/* Wishlist Heart Button */}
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
                  className={`absolute top-2 right-2 w-7 h-7 sm:w-8 sm:h-8 rounded-full items-center justify-center z-10 shadow-xs border ${
                    isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-100'
                  }`}
                >
                  <Ionicons
                    name={isWishlisted(item.id) ? 'heart' : 'heart-outline'}
                    size={15}
                    color={isWishlisted(item.id) ? '#EF4444' : isDarkMode ? '#F8FAFC' : '#334155'}
                  />
                </TouchableOpacity>

                {/* Image */}
                <Image
                  source={{ uri: item.imageUrl }}
                  className="w-full h-full"
                  resizeMode="cover"
                />

                {/* Interactive Weight Options Dropdown Popup */}
                {isOpen && item.variants && (
                  <View
                    className={`absolute top-2 left-2 right-2 rounded-xl shadow-2xl border overflow-hidden py-0.5 z-30 ${
                      isDarkMode ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'
                    }`}
                  >
                    {item.variants.map((v) => {
                      const isSelected =
                        v.weight.toLowerCase() === currentVariant.weight.toLowerCase();
                      return (
                        <TouchableOpacity
                          key={v.weight}
                          activeOpacity={0.8}
                          onPress={() => {
                            setSelectedVariants((prev) => ({ ...prev, [item.id]: v }));
                            setOpenDropdownId(null);
                          }}
                          className={`flex-row items-center justify-between px-3 py-1.5 rounded-none ${
                            isSelected
                              ? 'bg-[#6F4E37] dark:bg-amber-950'
                              : 'bg-transparent'
                          }`}
                        >
                          <Text
                            className={`text-[11px] ${
                              isSelected
                                ? 'font-black text-amber-300'
                                : 'font-semibold text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            {v.weight}
                          </Text>
                          <Text
                            className={`text-[11px] ${
                              isSelected
                                ? 'font-black text-amber-300'
                                : 'font-bold text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            ৳{formatAmount(v.price)}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                )}

                {/* Weight Tag Badge Button */}
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => setOpenDropdownId(isOpen ? null : item.id)}
                  className="bg-slate-800/90 px-2 py-0.5 rounded-lg flex-row items-center gap-0.5 absolute bottom-2 right-2 z-10 shadow-xs"
                >
                  <Text className="text-white text-[9px] sm:text-[10px] font-black uppercase">
                    {currentVariant.weight}
                  </Text>
                  <Ionicons
                    name={isOpen ? 'chevron-up' : 'chevron-down'}
                    size={11}
                    color="#FFFFFF"
                  />
                </TouchableOpacity>
              </View>

              {/* Product Info Content Area */}
              <View className="p-3 pt-2.5 pb-3 justify-between flex-1">
                <View>
                  <Text className="text-[10px] font-extrabold text-slate-400 tracking-wider uppercase mb-0.5">
                    {item.brand}
                  </Text>

                  <Text
                    numberOfLines={2}
                    className={`text-xs sm:text-sm font-extrabold leading-4 mb-1.5 ${
                      isDarkMode ? 'text-slate-100' : 'text-slate-900'
                    }`}
                  >
                    {item.title}
                  </Text>

                  <View className="flex-row items-center gap-1 mb-2">
                    <Ionicons name="star" size={12} color="#F59E0B" />
                    <Text className="text-xs font-black text-slate-700 dark:text-slate-300">
                      {item.rating}
                    </Text>
                    <Text className="text-[11px] font-semibold text-slate-400">
                      ({item.reviewsCount})
                    </Text>
                  </View>
                </View>

                {/* Price & Add Button Row */}
                <View className="flex-row items-center justify-between pt-1">
                  <View className="justify-center">
                    {currentVariant.oldPrice ? (
                      <Text className="text-[10px] sm:text-xs font-semibold text-slate-400 line-through">
                        ৳{formatAmount(currentVariant.oldPrice)}
                      </Text>
                    ) : null}
                    <Text
                      className={`text-sm sm:text-base font-black ${
                        isDarkMode ? 'text-slate-50' : 'text-slate-900'
                      }`}
                    >
                      ৳{formatAmount(currentVariant.price)}
                    </Text>
                  </View>

                  {/* Add to Cart / Quantity Stepper (- qty +) */}
                  <CardCartStepper
                    quantity={getQty(item.id)}
                    accentColor="#059669"
                    outOfStock={isProductOutOfStock(item) || isProductOutOfStock(currentVariant)}
                    onAdd={(e) => {
                      const pageX = e?.nativeEvent?.pageX || 100;
                      const pageY = e?.nativeEvent?.pageY || 200;
                      triggerFlyToCart({
                        startX: pageX - 18,
                        startY: pageY - 18,
                        imageUrl: item.imageUrl,
                        onComplete: () => {
                          cartStore.addItem({
                            id: item.id,
                            name: item.title,
                            price: currentVariant.price,
                            image: item.imageUrl,
                            category: 'grocery',
                          });
                          onAddToCart?.(item);
                        },
                      });
                    }}
                    onDecrement={() => decrement(item.id)}
                  />
                </View>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Loading Spinner for Infinite Scroll */}
      {isLoadingMore && (
        <View className="py-4 items-center justify-center w-full">
          <ActivityIndicator size="small" color="#059669" />
        </View>
      )}
    </View>
  );
};
