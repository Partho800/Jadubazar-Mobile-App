import React, { useState } from 'react';
import {
  View,
  TouchableOpacity,
  Image,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { useProduct } from '../../context/ProductContext';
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

export interface HappyHourProduct {
  id: string;
  brand: string;
  title: string;
  imageUrl: string;
  discountText: string;
  weight: string;
  rating: number;
  reviewsCount: number;
  oldPrice: number;
  price: number;
  category: string;
  variants?: WeightVariant[];
}

const FILTER_TABS = [
  { id: 'all', labelKey: 'allDeals' },
  { id: 'atta', labelKey: 'attaMaidaSuji' },
  { id: 'dryVeg', labelKey: 'dryVegetables' },
  { id: 'rice', labelKey: 'packedRice' },
  { id: 'oil', labelKey: 'oilGhee' },
];

interface GroceryHappyHourProps {
  onAddToCart?: (product: HappyHourProduct) => void;
  onViewAllPress?: () => void;
  products?: HappyHourProduct[];
  noMargin?: boolean;
}

export const GroceryHappyHour: React.FC<GroceryHappyHourProps> = ({
  onAddToCart,
  products,
  noMargin = false,
}) => {
  const { isDarkMode } = useTheme();
  const { t } = useLanguage();
  const { openProductDetails } = useProduct();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { triggerFlyToCart } = useFlyToCart();
  const { getQty, decrement } = useCartQuantities();
  const [activeTab, setActiveTab] = useState<string>('all');
  const [openDropdownId, setOpenDropdownId] = useState<string | null>(null);
  const [selectedVariants, setSelectedVariants] = useState<Record<string, WeightVariant>>({});

  const productSource: HappyHourProduct[] =
    Array.isArray(products) ? products : [];

  if (productSource.length === 0) {
    return null;
  }

  const filteredProducts: HappyHourProduct[] =
    activeTab === 'all'
      ? productSource
      : productSource.filter(
          (p) =>
            p.category?.toLowerCase().includes(activeTab.toLowerCase()) ||
            p.title?.toLowerCase().includes(activeTab.toLowerCase())
        );

  const displayList = filteredProducts.length > 0 ? filteredProducts : productSource;

  return (
    <View className={noMargin ? 'w-full relative' : 'mx-1.5 sm:mx-2 my-5 relative'}>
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

      {/* Main Container Card (Background shadow removed, 2 sides padding reduced) */}
      <View
        className={`rounded-2xl border p-2 sm:p-3 ${
          isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-[#F8FAFC] border-slate-200/80'
        }`}
      >
        {/* 1. Header Row (HAPPY HOUR Title + Countdown Timer Pills, View All button removed) */}
        <View className="flex-row flex-wrap items-center justify-between gap-y-2 mb-3">
          {/* Section Title */}
          <Text
            className={`text-lg sm:text-xl font-black tracking-tight ${
              isDarkMode ? 'text-slate-50' : 'text-slate-900'
            }`}
          >
            {t('happyHourTitle')}
          </Text>

          {/* Countdown Timer Pills */}
          <View className="flex-row items-center gap-1.5">
            {/* Hours Pill */}
            <View className="bg-[#E11D48] px-2.5 py-1 rounded-xl items-center justify-center">
              <Text className="text-white text-xs font-black">23</Text>
              <Text className="text-white text-[9px] font-bold tracking-tighter uppercase">
                {t('hoursLabel')}
              </Text>
            </View>

            {/* Minutes Pill */}
            <View className="bg-[#E11D48] px-2.5 py-1 rounded-xl items-center justify-center">
              <Text className="text-white text-xs font-black">17</Text>
              <Text className="text-white text-[9px] font-bold tracking-tighter uppercase">
                {t('minsLabel')}
              </Text>
            </View>

            {/* Seconds Pill */}
            <View className="bg-[#E11D48] px-2.5 py-1 rounded-xl items-center justify-center">
              <Text className="text-white text-xs font-black">32</Text>
              <Text className="text-white text-[9px] font-bold tracking-tighter uppercase">
                {t('secsLabel')}
              </Text>
            </View>

            {/* Left Badge */}
            <View
              className={`px-2.5 py-1 rounded-full border border-[#E11D48] ${
                isDarkMode ? 'bg-slate-900' : 'bg-white'
              }`}
            >
              <Text className="text-[#E11D48] text-xs font-bold">
                {t('leftText')}
              </Text>
            </View>
          </View>
        </View>

        {/* 2. Sub-Category Filter Bar (Horizontal Pill Tabs) */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, paddingBottom: 4 }}
        >
          {FILTER_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                activeOpacity={0.8}
                onPress={() => setActiveTab(tab.id)}
                className={`px-3.5 py-1.5 rounded-full border ${
                  isActive
                    ? 'bg-[#FBBF24] border-[#FBBF24]'
                    : isDarkMode
                    ? 'bg-slate-950 border-slate-800'
                    : 'bg-white border-slate-200'
                }`}
              >
                <Text
                  className={`text-xs font-bold ${
                    isActive
                      ? 'text-slate-950'
                      : isDarkMode
                      ? 'text-slate-300'
                      : 'text-slate-700'
                  }`}
                >
                  {t(tab.labelKey)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* 3. Divider Line */}
        <View
          className={`h-[1px] w-full my-3 ${
            isDarkMode ? 'bg-slate-800' : 'bg-slate-200/80'
          }`}
        />

        {/* 4. Product Cards - 2-Column Vertical Grid (All necha thakbe, site by site na) */}
        <View className="flex-row flex-wrap justify-between gap-y-3">
          {displayList.map((item) => {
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
                className={`border overflow-hidden shadow-xs relative justify-between ${
                  isDarkMode
                    ? 'bg-slate-950 border-slate-800'
                    : 'bg-white border-slate-200/90'
                }`}
              >
                {/* Product Image Box */}
                <View className="w-full h-[150px] bg-slate-100 dark:bg-slate-900 relative items-center justify-center overflow-hidden">
                  {/* Discount Badge Ribbon */}
                  {activeDiscountText ? (
                    <View className="absolute top-0 left-2.5 z-10">
                      <DiscountRibbonBadge discountText={activeDiscountText} />
                    </View>
                  ) : null}

                  {/* Wishlist Heart Icon */}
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

                  {/* Full Bleed Image */}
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

                  {/* Weight Tag Badge Button with Chevron Toggle */}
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

                    {/* Rating */}
                    <View className="flex-row items-center gap-1 mb-2">
                      <Ionicons name="star" size={12} color="#F59E0B" />
                      <Text
                        className={`text-xs font-black ${
                          isDarkMode ? 'text-slate-300' : 'text-slate-700'
                        }`}
                      >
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

        {/* 5. Footer Subtitle */}
        <View
          className={`h-[1px] w-full mt-4 mb-3 ${
            isDarkMode ? 'bg-slate-800' : 'bg-slate-200/60'
          }`}
        />
        <Text
          className={`text-xs font-semibold text-center ${
            isDarkMode ? 'text-slate-400' : 'text-slate-500'
          }`}
        >
          {filteredProducts.length} {t('happyHourSub')}
        </Text>
      </View>
    </View>
  );
};
