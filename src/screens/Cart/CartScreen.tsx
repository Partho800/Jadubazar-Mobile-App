import React, { useState, useEffect } from 'react';
import {
  View,
  TouchableOpacity,
  ScrollView,
  Image,
  Alert,
  Platform,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { useCategory } from '../../context/CategoryContext';
import { useUser } from '../../context/UserContext';
import { useMenuDrawer } from '../../context/MenuDrawerContext';
import {
  EcommerceStickyCategoryBar,
  STICKY_CATEGORY_BAR_HEIGHT,
  useStickyCategoryScroll,
  stickyBarSharedStyles,
} from '../../components/Ecommerce/EcommerceStickyCategoryBar';
import { EmptyBagCard } from '../../components/common/EmptyBagCard';
import { EmptyCartIllustration } from '../../components/common/EmptyCartIllustration';
import { cartStore, CartItem } from '../../store/cartStore';
import { AppText as Text } from '../../components/common/AppText';
import { useValidateCartMutation } from '../../api/rtk/orderApi';
import { resolveImageUrl } from '../../api/config';
import { formatAmount } from '../../utils/formatPrice';

export const CartScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { theme, isDarkMode } = useTheme();
  const { t, isBangla } = useLanguage();
  const { activeCategoryColor, setActiveCategory } = useCategory();
  const { isLoggedIn } = useUser();
  const { openMenuDrawer } = useMenuDrawer();
  const { menuTranslateY, resetStickyMenu, handleStickyScroll } = useStickyCategoryScroll();

  const handleTopCategorySelect = (catId: string) => {
    resetStickyMenu();
    setActiveCategory(catId);
    try {
      navigation.navigate('HomeTab');
    } catch (e) {}
  };

  const [cartItems, setCartItems] = useState<CartItem[]>(cartStore.getItems());
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    cartStore.getItems().map((i) => i.id)
  );
  const [appliedDiscount, setAppliedDiscount] = useState<number>(0);

  // Sync with cartStore (all items selected by default, new items auto-selected)
  useEffect(() => {
    const items = cartStore.getItems();
    const sanitizedItems = items.map((item) => ({
      ...item,
      image: resolveImageUrl(item.image) || '',
    }));

    setCartItems(sanitizedItems);
    setSelectedIds(sanitizedItems.map((i) => i.id));

    return cartStore.subscribe(() => {
      const currentItems = cartStore.getItems().map((item) => ({
        ...item,
        image: resolveImageUrl(item.image) || '',
      }));
      setCartItems(currentItems);
      setSelectedIds((prev) => {
        const currentIds = currentItems.map((i) => i.id);
        const kept = prev.filter((id) => currentIds.includes(id));
        const newlyAdded = currentIds.filter((id) => !prev.includes(id));
        return [...kept, ...newlyAdded];
      });
    });
  }, []);

  const selectedItems = cartItems.filter((item) => selectedIds.includes(item.id));
  const isAllSelected = cartItems.length > 0 && selectedItems.length === cartItems.length;

  const toggleItemSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (isAllSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(cartItems.map((i) => i.id));
    }
  };

  const totalItemCount = selectedItems.reduce((acc, item) => acc + item.quantity, 0);

  // Subtotal calculated from marked/selected items only
  const subtotal = selectedItems.reduce((acc, item) => acc + item.price * item.quantity, 0);

  const deliveryCharge = subtotal >= 1000 || subtotal === 0 ? 0 : 45;
  const remainingForFreeDelivery = Math.max(0, 1000 - subtotal);
  const freeDeliveryPercent = Math.min(100, Math.round((subtotal / 1000) * 100));

  const grandTotal = Math.max(0, subtotal + deliveryCharge - appliedDiscount);

  const handleClearAll = () => {
    Alert.alert(
      isBangla ? 'শপিং ব্যাগ খালি করুন' : 'Clear Shopping Bag',
      isBangla ? 'আপনি কি ব্যাগ থেকে সব পণ্য মুছে ফেলতে চান?' : 'Are you sure you want to remove all items from your bag?',
      [
        { text: isBangla ? 'বাতিল' : 'Cancel', style: 'cancel' },
        {
          text: isBangla ? 'সব মুছুন' : 'Clear All',
          style: 'destructive',
          onPress: () => {
            cartStore.clearCart();
            setAppliedDiscount(0);
          },
        },
      ]
    );
  };

  const [validateCart] = useValidateCartMutation();

  const handleCheckout = () => {
    if (!isLoggedIn) {
      openMenuDrawer();
      return;
    }

    if (selectedItems.length === 0) {
      Alert.alert(
        isBangla ? 'পণ্য নির্বাচন করুন' : 'Select Items',
        isBangla ? 'চেকআউট করতে অন্তত ১টি পণ্য মার্ক করুন।' : 'Please mark at least 1 item to proceed to checkout.'
      );
      return;
    }

    try {
      validateCart({
        items: selectedItems.map((i) => ({
          id: i.id,
          quantity: i.quantity,
          price: i.price,
        })),
      }).catch((e) => console.log('[Cart] Validation note:', e));
    } catch (e) {}

    try {
      navigation.navigate('CheckoutTab', { selectedItemIds: selectedIds });
    } catch (e) {
      console.log('Navigation error:', e);
    }
  };

  if (cartItems.length === 0) {
    return (
      <View
        style={{ backgroundColor: isDarkMode ? '#0F172A' : '#F8FAFC' }}
        className="flex-1"
      >
        <SafeAreaView edges={['top']} style={{ backgroundColor: theme.background }} />
        <EcommerceStickyCategoryBar onSelectCategory={handleTopCategorySelect} />

        <View className="flex-1 items-center justify-center px-8 -mt-6">
          {/* 1. Compact SVG Illustration */}
          <View className="items-center justify-center mb-6">
            <EmptyCartIllustration width={220} height={184} />
          </View>

          {/* 2. Main Title */}
          <Text
            className={`text-xl sm:text-2xl font-black text-center mb-2 tracking-tight ${
              isDarkMode ? 'text-slate-50' : 'text-slate-900'
            }`}
          >
            {isBangla ? 'আপনার কার্ট একদম খালি' : 'Your Cart is Empty'}
          </Text>

          {/* 3. Subtitle Description */}
          <Text
            className={`text-xs sm:text-sm font-medium text-center leading-relaxed max-w-xs mb-7 ${
              isDarkMode ? 'text-slate-400' : 'text-slate-500'
            }`}
          >
            {isBangla
              ? 'এখনো কোনো পণ্য যোগ করা হয়নি। কেনাকাটা শুরু করতে পছন্দের পণ্য বেছে নিন।'
              : "Looks like you haven't added anything to your cart yet. Explore our products and start shopping!"}
          </Text>

          {/* 4. Action Button: Start Shopping */}
          <TouchableOpacity
            activeOpacity={0.88}
            onPress={() => {
              try {
                navigation.navigate('HomeTab');
              } catch (e) {
                console.log('Navigation error:', e);
              }
            }}
            style={{
              backgroundColor: activeCategoryColor,
              shadowColor: activeCategoryColor,
              shadowOffset: { width: 0, height: 6 },
              shadowOpacity: 0.35,
              shadowRadius: 10,
              elevation: 8,
            }}
            className="flex-row items-center gap-2 px-6 py-3.5 rounded-full"
          >
            <Ionicons name="bag-handle" size={17} color="#FFFFFF" />
            <Text className="text-white text-xs sm:text-sm font-black">
              {isBangla ? 'কেনাকাটা শুরু করুন' : 'Start Shopping'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View
      style={{ backgroundColor: isDarkMode ? '#0F172A' : '#F8FAFC' }}
      className="flex-1"
    >
      <SafeAreaView edges={['top']} style={{ backgroundColor: theme.background, zIndex: 60 }} />

      <View style={stickyBarSharedStyles.contentWrapper}>
        <Animated.View
          style={[
            stickyBarSharedStyles.stickyWrapper,
            { transform: [{ translateY: menuTranslateY }] },
          ]}
        >
          <EcommerceStickyCategoryBar onSelectCategory={handleTopCategorySelect} />
        </Animated.View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          onScroll={(e) => {
            const { contentOffset, layoutMeasurement, contentSize } = e.nativeEvent;
            handleStickyScroll(contentOffset.y, layoutMeasurement.height, contentSize?.height);
          }}
          scrollEventThrottle={16}
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingTop: STICKY_CATEGORY_BAR_HEIGHT + 12,
            paddingBottom: Platform.OS === 'ios' ? 220 : 200,
          }}
        >
        {/* 2. Top Title & Header Row */}
        <View className="flex-row items-center justify-between mb-4">
          <View className="flex-row items-center gap-2">
            <View
              style={{ backgroundColor: `${activeCategoryColor}20` }}
              className="w-8 h-8 rounded-full items-center justify-center"
            >
              <Ionicons name="bag-handle" size={18} color={activeCategoryColor} />
            </View>
            <Text
              className={`text-xl font-black tracking-tight ${
                isDarkMode ? 'text-slate-50' : 'text-slate-900'
              }`}
            >
              {t('shoppingBag')}
            </Text>
            <View
              style={{ backgroundColor: `${activeCategoryColor}18` }}
              className="px-2.5 py-0.5 rounded-full"
            >
              <Text style={{ color: activeCategoryColor }} className="text-xs font-black">
                {totalItemCount} {t('items')}
              </Text>
            </View>
          </View>

          {cartItems.length > 0 && (
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={handleClearAll}
              className={`flex-row items-center gap-1 px-3 py-1.5 rounded-full border active:scale-95 ${
                isDarkMode
                  ? 'border-red-900/60 bg-red-950/40'
                  : 'border-red-200 bg-red-50'
              }`}
            >
              <Ionicons name="trash-outline" size={13} color="#EF4444" />
              <Text className="text-xs font-extrabold text-red-500">{t('clearAll')}</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* 4. Category Grouped Items Card */}
            <View
              className={`p-3.5 rounded-2xl mb-4 ${
                isDarkMode ? 'bg-slate-900' : 'bg-white'
              }`}
            >
              {/* Group Header */}
              <View
                className={`flex-row items-center justify-between mb-3 pb-2.5 border-b ${
                  isDarkMode ? 'border-slate-800' : 'border-slate-100'
                }`}
              >
                <View className="flex-row items-center gap-2">
                  <Ionicons name="cart" size={18} color={activeCategoryColor} />
                  <Text
                    className={`text-sm font-black ${
                      isDarkMode ? 'text-slate-100' : 'text-slate-900'
                    }`}
                  >
                    {isBangla ? 'ব্যাগ আইটেম' : 'Bag Items'}
                  </Text>
                  <View
                    style={{ backgroundColor: activeCategoryColor }}
                    className="px-2 py-0.5 rounded-full"
                  >
                    <Text className="text-[10px] font-black text-white">{selectedItems.length}/{cartItems.length}</Text>
                  </View>
                </View>

                {/* Select All Toggle */}
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={toggleSelectAll}
                  className="flex-row items-center gap-1.5"
                >
                  <Ionicons
                    name={isAllSelected ? 'checkbox' : 'square-outline'}
                    size={18}
                    color={isAllSelected ? activeCategoryColor : isDarkMode ? '#64748B' : '#94A3B8'}
                  />
                  <Text
                    className={`text-xs font-extrabold ${
                      isDarkMode ? 'text-slate-300' : 'text-slate-700'
                    }`}
                  >
                    {isBangla ? 'সব সিলেক্ট' : 'Select All'}
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Items List Inside Group */}
              <View className="gap-2.5">
                {cartItems.map((item) => {
                  const isSelected = selectedIds.includes(item.id);
                  return (
                    <View
                      key={item.id}
                      className={`flex-row items-center p-2.5 rounded-2xl ${
                        isDarkMode ? 'bg-slate-900' : 'bg-white'
                      }`}
                    >
                      {/* Mark / Checkbox */}
                      <TouchableOpacity
                        activeOpacity={0.75}
                        onPress={() => toggleItemSelect(item.id)}
                        hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                        className="mr-2.5 items-center justify-center"
                      >
                        <Ionicons
                          name={isSelected ? 'checkbox' : 'square-outline'}
                          size={21}
                          color={isSelected ? activeCategoryColor : isDarkMode ? '#475569' : '#CBD5E1'}
                        />
                      </TouchableOpacity>

                      {/* Product Thumbnail */}
                      <View
                        className={`w-16 h-16 rounded-xl overflow-hidden relative mr-3 items-center justify-center ${
                          isDarkMode ? 'bg-slate-800' : 'bg-slate-100'
                        }`}
                      >
                        {item.image ? (
                          <Image
                            source={{ uri: item.image }}
                            className="w-full h-full"
                            resizeMode="cover"
                          />
                        ) : (
                          <Ionicons
                            name="bag-handle-outline"
                            size={24}
                            color={isDarkMode ? '#64748B' : '#94A3B8'}
                          />
                        )}
                        {(() => {
                          const rawCat = String(item.category || '').toLowerCase();
                          const catKey =
                            item.isPreOrder ||
                            rawCat.includes('food') ||
                            rawCat.includes('biriyani') ||
                            rawCat.includes('burger') ||
                            rawCat.includes('platter') ||
                            rawCat.includes('dessert')
                              ? 'food'
                              : rawCat.includes('groc')
                              ? 'grocery'
                              : item.prescriptionRequired ||
                                item.requiresPrescription ||
                                item.isRx ||
                                rawCat.includes('pharm') ||
                                rawCat.includes('med')
                              ? 'pharmacy'
                              : rawCat.includes('serv')
                              ? 'services'
                              : 'ecommerce';

                          const catColor =
                            catKey === 'food'
                              ? '#FF6B00'
                              : catKey === 'grocery'
                              ? '#059669'
                              : catKey === 'pharmacy'
                              ? '#009689'
                              : catKey === 'services'
                              ? '#432DD7'
                              : '#2563EB';

                          const catLabel =
                            catKey === 'food'
                              ? isBangla ? 'ফুড' : 'FOOD'
                              : catKey === 'grocery'
                              ? isBangla ? 'গ্রোসারি' : 'GROC'
                              : catKey === 'pharmacy'
                              ? isBangla ? 'ফার্মেসি' : 'PHARMA'
                              : catKey === 'services'
                              ? isBangla ? 'সার্ভিস' : 'SERV'
                              : isBangla ? 'ই-কম' : 'E-COM';

                          return (
                            <View
                              style={{ backgroundColor: catColor }}
                              className="absolute bottom-0 left-0 right-0 py-0.5 items-center"
                            >
                              <Text className="text-[8px] font-black text-white tracking-widest uppercase">
                                {catLabel}
                              </Text>
                            </View>
                          );
                        })()}
                      </View>

                      {/* Item Content Info */}
                      <View className="flex-1">
                        <View className="flex-row items-start justify-between">
                          <View className="flex-1 mr-2">
                            <Text
                              numberOfLines={1}
                              className={`text-xs font-black ${
                                isDarkMode ? 'text-slate-100' : 'text-slate-900'
                              }`}
                            >
                              {item.name}
                            </Text>
                            {item.selectedSize || item.selectedColor ? (
                              <Text
                                className={`text-[10px] font-semibold mt-0.5 ${
                                  isDarkMode ? 'text-slate-400' : 'text-slate-500'
                                }`}
                              >
                                {[item.selectedSize, item.selectedColor].filter(Boolean).join(' • ')}
                              </Text>
                            ) : null}
                          </View>

                          {/* Delete / Remove Option beside each item */}
                          <TouchableOpacity
                            activeOpacity={0.7}
                            onPress={() => cartStore.removeItem(item.id)}
                            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                            className="w-7 h-7 rounded-full items-center justify-center bg-rose-500/10 active:bg-rose-500/20"
                          >
                            <Ionicons
                              name="trash-outline"
                              size={15}
                              color="#EF4444"
                            />
                          </TouchableOpacity>
                        </View>

                        <View className="flex-row items-center justify-between mt-2">
                          <View className="flex-row items-baseline gap-1">
                            <Text
                              className={`text-sm font-black ${
                                isDarkMode ? 'text-slate-100' : 'text-slate-900'
                              }`}
                            >
                              ৳{formatAmount(item.price * item.quantity)}
                            </Text>
                            <Text className="text-[10px] font-semibold text-slate-400">
                              ৳{formatAmount(item.price)}/{isBangla ? 'ইউনিট' : 'unit'}
                            </Text>
                          </View>

                          {/* Stepper Quantity Control */}
                          <View
                            className={`flex-row items-center rounded-xl h-7 px-1.5 gap-1.5 ${
                              isDarkMode ? 'bg-slate-800' : 'bg-slate-100'
                            }`}
                          >
                            <TouchableOpacity
                              activeOpacity={0.7}
                              onPress={() =>
                                cartStore.updateQuantity(item.id, item.quantity - 1)
                              }
                              className="w-5 h-5 items-center justify-center"
                            >
                              <Ionicons
                                name="remove"
                                size={13}
                                color={isDarkMode ? '#F8FAFC' : '#0F172A'}
                              />
                            </TouchableOpacity>

                            <Text
                              className={`text-xs font-black min-w-[14px] text-center ${
                                isDarkMode ? 'text-slate-100' : 'text-slate-900'
                              }`}
                            >
                              {item.quantity}
                            </Text>

                            <TouchableOpacity
                              activeOpacity={0.7}
                              onPress={() =>
                                cartStore.updateQuantity(item.id, item.quantity + 1)
                              }
                              className="w-5 h-5 items-center justify-center"
                            >
                              <Ionicons
                                name="add"
                                size={13}
                                color={isDarkMode ? '#F8FAFC' : '#0F172A'}
                              />
                            </TouchableOpacity>
                          </View>
                        </View>
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>

            {/* 5. ORDER SUMMARY Card */}
            <View
              className={`p-4 rounded-2xl mb-4 ${
                isDarkMode ? 'bg-slate-900' : 'bg-white'
              }`}
            >
              <Text className="text-xs font-black text-slate-400 uppercase tracking-wider mb-3">
                {t('orderSummaryTitle')}
              </Text>

              <View className="flex-row items-center justify-between mb-2">
                <Text
                  className={`text-xs font-semibold ${
                    isDarkMode ? 'text-slate-400' : 'text-slate-600'
                  }`}
                >
                  {t('itemsSubtotal')}
                </Text>
                <Text
                  className={`text-xs font-black ${
                    isDarkMode ? 'text-slate-100' : 'text-slate-900'
                  }`}
                >
                  ৳{formatAmount(subtotal)}
                </Text>
              </View>

              <View className="flex-row items-center justify-between mb-2">
                <Text
                  className={`text-xs font-semibold ${
                    isDarkMode ? 'text-slate-400' : 'text-slate-600'
                  }`}
                >
                  {t('deliveryCharge')}
                </Text>
                <Text
                  className={`text-xs font-black ${
                    isDarkMode ? 'text-slate-100' : 'text-slate-900'
                  }`}
                >
                  {deliveryCharge === 0 ? t('freeText') : `৳${formatAmount(deliveryCharge)}`}
                </Text>
              </View>

              {appliedDiscount > 0 && (
                <View className="flex-row items-center justify-between mb-2">
                  <Text className="text-xs font-semibold text-emerald-500">
                    {t('promoDiscount')} (20%)
                  </Text>
                  <Text className="text-xs font-black text-emerald-500">
                    -৳{formatAmount(appliedDiscount)}
                  </Text>
                </View>
              )}

              <View
                className={`h-px my-2.5 ${
                  isDarkMode ? 'bg-slate-800' : 'bg-slate-100'
                }`}
              />

              <View className="flex-row items-center justify-between">
                <Text
                  className={`text-sm font-black ${
                    isDarkMode ? 'text-slate-100' : 'text-slate-900'
                  }`}
                >
                  {t('grandTotalTitle')}
                </Text>
                <Text style={{ color: activeCategoryColor }} className="text-base font-black">
                  ৳{formatAmount(grandTotal)}
                </Text>
              </View>
            </View>
        </ScrollView>
      </View>

      {/* 6. Sticky Bottom Checkout Bar */}
      {cartItems.length > 0 && (
        <View
          style={{
            bottom: Platform.OS === 'ios' ? 98 : 90,
          }}
          className={`absolute left-3 right-3 rounded-2xl flex-row items-center justify-between px-4 py-3 z-50 ${
            isDarkMode ? 'bg-slate-900' : 'bg-white'
          }`}
        >
          <View className="flex-1 mr-2">
            <Text className="text-[10px] font-black text-slate-400 uppercase tracking-wider">
              {t('grandTotalHeader')} ({totalItemCount} {t('items')})
            </Text>
            <Text style={{ color: activeCategoryColor }} className="text-lg font-black mt-0.5">
              ৳{formatAmount(grandTotal)}
            </Text>
          </View>

          <TouchableOpacity
            activeOpacity={0.88}
            onPress={handleCheckout}
            style={{
              backgroundColor: activeCategoryColor,
            }}
            className="flex-row items-center gap-2 px-5 py-3 rounded-xl active:scale-95"
          >
            <Text className="text-xs font-black text-white">{t('checkoutBtn')}</Text>
            <Ionicons name="arrow-forward" size={15} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};
