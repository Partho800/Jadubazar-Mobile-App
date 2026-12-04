import React, { useState, useEffect } from 'react';
import {
  View,
  TouchableOpacity,
  ScrollView,
  Image,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText as Text } from '../../components/common/AppText';
import { wishlistStore } from '../../store/wishlistStore';
import { cartStore } from '../../store/cartStore';
import { useMenuDrawer } from '../../context/MenuDrawerContext';
import {
  useGetWishlistQuery,
  useRemoveFromWishlistMutation,
  useClearWishlistMutation,
  WishlistItem,
} from '../../api/rtk/wishlistApi';
import { resolveImageUrl } from '../../api/config';
import { ShimmerBox } from '../../components/common/Skeleton';
import { formatAmount } from '../../utils/formatPrice';

export const WishlistScreen: React.FC = () => {
  const { isDarkMode } = useTheme();
  const { isBangla } = useLanguage();
  const navigation = useNavigation<any>();
  const { openAccountSideDrawer } = useMenuDrawer();

  // Tab filter: PRODUCTS | RESTAURANTS | SERVICES matching Image 2
  const [activeTab, setActiveTab] = useState<'PRODUCTS' | 'RESTAURANTS' | 'SERVICES'>('PRODUCTS');

  // Live API Query: GET /api/ecommerce/client/wishlist
  const { data: apiWishlist = [], isLoading, isFetching } = useGetWishlistQuery();
  const [removeItemMutation] = useRemoveFromWishlistMutation();
  const [clearWishlistMutation] = useClearWishlistMutation();

  const [wishlistItems, setWishlistItems] = useState<WishlistItem[]>(wishlistStore.getItems());

  // Keep local store in sync with live API data
  useEffect(() => {
    if (apiWishlist && apiWishlist.length > 0) {
      wishlistStore.syncFromApi(apiWishlist);
      setWishlistItems(apiWishlist);
    }
  }, [apiWishlist]);

  // Subscribe to changes in wishlistStore
  useEffect(() => {
    setWishlistItems(wishlistStore.getItems());
    const unsubscribe = wishlistStore.subscribe(() => {
      setWishlistItems([...wishlistStore.getItems()]);
    });
    return () => unsubscribe();
  }, []);

  const handleRemove = async (id: string) => {
    try {
      await removeItemMutation(id).unwrap();
    } catch (e) {}
    wishlistStore.removeItem(id);
  };

  const handleClearAll = () => {
    Alert.alert(
      isBangla ? 'উইশলিস্ট খালি করবেন?' : 'Clear Wishlist?',
      isBangla
        ? 'আপনি কি নিশ্চিত যে আপনার সমস্ত সংরক্ষিত পছন্দের পণ্য মুছে ফেলতে চান?'
        : 'Are you sure you want to remove all saved items from your wishlist?',
      [
        { text: isBangla ? 'না' : 'Cancel', style: 'cancel' },
        {
          text: isBangla ? 'হ্যাঁ, মুছুন' : 'Yes, Clear All',
          style: 'destructive',
          onPress: async () => {
            try {
              await clearWishlistMutation().unwrap();
            } catch (e) {}
            wishlistStore.clear();
          },
        },
      ]
    );
  };

  const handleAddToCart = (item: WishlistItem) => {
    cartStore.addItem({
      id: item.id,
      name: item.name,
      price: item.price,
      image: item.image,
    });
    Alert.alert(
      isBangla ? 'কার্টে যুক্ত হয়েছে!' : 'Added to Cart!',
      isBangla ? `${item.name} কার্টে যুক্ত করা হয়েছে।` : `${item.name} has been added to your cart.`
    );
  };

  const handleAddAllToCart = () => {
    wishlistItems.forEach((item) => {
      cartStore.addItem({
        id: item.id,
        name: item.name,
        price: item.price,
        image: item.image,
      });
    });
    Alert.alert(
      isBangla ? 'সব পণ্য কার্টে যোগ করা হয়েছে!' : 'All Items Added!',
      isBangla
        ? `${wishlistItems.length}টি পণ্য সফলভাবে আপনার কার্টে যুক্ত হয়েছে।`
        : `${wishlistItems.length} items have been added to your cart.`
    );
  };

  const cardBg = isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200';

  // Filter items based on active tab
  const filteredItems = wishlistItems.filter((item: any) => {
    if (activeTab === 'PRODUCTS') {
      return !item.category || item.category === 'ecommerce' || item.category === 'grocery' || item.category === 'pharmacy';
    }
    if (activeTab === 'RESTAURANTS') {
      return item.category === 'food' || item.isRestaurant;
    }
    if (activeTab === 'SERVICES') {
      return item.category === 'services' || item.isService;
    }
    return true;
  });

  return (
    <View className={`flex-1 ${isDarkMode ? 'bg-slate-950' : 'bg-[#F8FAFC]'}`}>
      <SafeAreaView edges={['top']} style={{ backgroundColor: isDarkMode ? '#020617' : '#F8FAFC' }} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 16, paddingBottom: 110, gap: 14 }}
      >
        {/* 1. TOP HEADER BAR CARD WITH [☰ MENU] */}
        <View
          className={`px-4 py-3.5 rounded-2xl border flex-row items-center justify-between shadow-sm ${
            isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80'
          }`}
        >
          {/* Left: Icon & Wishlist Manager Title */}
          <View className="flex-row items-center gap-2.5">
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => {
                if (navigation.canGoBack()) {
                  navigation.goBack();
                } else {
                  navigation.navigate('HomeTab');
                }
              }}
              className="w-8 h-8 rounded-full border items-center justify-center mr-0.5"
              style={{
                backgroundColor: isDarkMode ? '#1E293B' : '#F1F5F9',
                borderColor: isDarkMode ? '#334155' : '#E2E8F0',
              }}
            >
              <Ionicons name="arrow-back" size={17} color={isDarkMode ? '#F8FAFC' : '#1E293B'} />
            </TouchableOpacity>

            <View
              className="w-8 h-8 rounded-full border items-center justify-center"
              style={{
                backgroundColor: '#EFF6FF',
                borderColor: '#BFDBFE',
              }}
            >
              <Ionicons name="person-outline" size={16} color="#2563EB" />
            </View>
            <Text
              className={`text-base font-black tracking-tight ${
                isDarkMode ? 'text-slate-50' : 'text-slate-900'
              }`}
            >
              Wishlist Manager
            </Text>
          </View>
        </View>

        {/* 2. MAIN WISHLIST CARD MATCHING IMAGE 2 */}
        <View
          className={`p-5 rounded-2xl border shadow-sm ${
            isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80'
          }`}
        >
          {/* Header Row: Title, Subtitle & Total Badge */}
          <View className="flex-row items-start justify-between mb-4">
            <View className="flex-1 pr-2">
              <Text
                className={`text-xl font-black tracking-tight ${
                  isDarkMode ? 'text-slate-50' : 'text-slate-900'
                }`}
              >
                MY WISHLIST
              </Text>
              <Text
                className={`text-xs font-semibold leading-relaxed mt-1 ${
                  isDarkMode ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                Manage your bookmarked products, restaurants, and home services.
              </Text>
            </View>

            {/* Total Badge Pill */}
            <View
              className={`px-3 py-1.5 rounded-full border ${
                isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-slate-100 border-slate-200'
              }`}
            >
              <Text
                className={`text-xs font-black ${
                  isDarkMode ? 'text-slate-200' : 'text-slate-700'
                }`}
              >
                Total: {wishlistItems.length} Favorites
              </Text>
            </View>
          </View>

          {/* Thin Divider Line */}
          <View
            className={`h-[1px] w-full my-1 ${
              isDarkMode ? 'bg-slate-800' : 'bg-slate-100'
            }`}
          />

          {/* Filter Tabs matching Image 2 (PRODUCTS | RESTAURANTS | SERVICES) */}
          <View
            className={`flex-row p-1 rounded-2xl border my-3 ${
              isDarkMode ? 'bg-slate-950 border-slate-800' : 'bg-slate-100 border-slate-200/80'
            }`}
          >
            {(['PRODUCTS', 'RESTAURANTS', 'SERVICES'] as const).map((tab) => {
              const isActive = activeTab === tab;
              return (
                <TouchableOpacity
                  key={tab}
                  activeOpacity={0.8}
                  onPress={() => setActiveTab(tab)}
                  className={`flex-1 py-2.5 rounded-xl items-center justify-center ${
                    isActive
                      ? isDarkMode
                        ? 'bg-slate-800 shadow-sm'
                        : 'bg-white shadow-sm'
                      : 'bg-transparent'
                  }`}
                >
                  <Text
                    className={`text-[11px] font-black tracking-wider uppercase ${
                      isActive
                        ? isDarkMode
                          ? 'text-slate-50'
                          : 'text-slate-900'
                        : isDarkMode
                        ? 'text-slate-400'
                        : 'text-slate-500'
                    }`}
                  >
                    {tab}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* BULK ACTIONS (IF ITEMS EXIST) */}
          {!isLoading && filteredItems.length > 0 && (
            <View className="flex-row items-center justify-between gap-3 my-2">
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={handleAddAllToCart}
                className="flex-1 bg-amber-500 py-2.5 px-4 rounded-xl flex-row items-center justify-center gap-2 shadow-sm"
              >
                <Ionicons name="cart" size={16} color="#0F172A" />
                <Text className="text-xs font-black text-slate-900">
                  {isBangla ? 'সব কার্টে যোগ করুন' : 'Add All to Cart'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.7}
                onPress={handleClearAll}
                className={`py-2.5 px-3.5 rounded-xl border flex-row items-center gap-1.5 ${
                  isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <Ionicons name="trash-outline" size={15} color="#F43F5E" />
                <Text className="text-xs font-bold text-rose-500">
                  {isBangla ? 'মুছুন' : 'Clear'}
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {/* LOADING SHIMMER STATE */}
          {isLoading && wishlistItems.length === 0 && (
            <View className="pt-4 gap-3.5">
              {[1, 2, 3].map((i) => (
                <View
                  key={i}
                  className={`p-3.5 rounded-2xl border flex-row items-center gap-3.5 ${cardBg}`}
                >
                  <ShimmerBox width={74} height={74} borderRadius={14} />
                  <View className="flex-1 justify-between h-20 py-1">
                    <ShimmerBox width="85%" height={16} borderRadius={6} />
                    <ShimmerBox width="40%" height={20} borderRadius={6} />
                    <View className="flex-row gap-2">
                      <ShimmerBox width="70%" height={30} borderRadius={10} />
                      <ShimmerBox width={34} height={30} borderRadius={10} />
                    </View>
                  </View>
                </View>
              ))}
            </View>
          )}

          {/* WISHLIST ITEMS LIST OR EMPTY STATE MATCHING IMAGE 2 */}
          {!isLoading && (
            <View className="pt-2">
              {filteredItems.length === 0 ? (
                /* Empty state with heart outline matching Image 2 */
                <View className="items-center justify-center py-12 gap-3">
                  <Ionicons
                    name="heart-outline"
                    size={48}
                    color={isDarkMode ? '#475569' : '#64748B'}
                  />
                  <Text
                    className={`text-sm font-bold text-center ${
                      isDarkMode ? 'text-slate-400' : 'text-slate-600'
                    }`}
                  >
                    No products favorited yet.
                  </Text>
                </View>
              ) : (
                <View className="gap-3">
                  {filteredItems.map((item) => {
                    const resolvedImg = resolveImageUrl(item.image);

                    return (
                      <View
                        key={item.id}
                        className={`p-3.5 rounded-2xl border flex-row items-center gap-3.5 shadow-sm ${
                          isDarkMode ? 'bg-slate-800/80 border-slate-700' : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        <View className="relative">
                          {resolvedImg ? (
                            <Image
                              source={{ uri: resolvedImg }}
                              className="w-20 h-20 rounded-xl bg-white"
                              resizeMode="cover"
                            />
                          ) : (
                            <View className="w-20 h-20 rounded-xl bg-slate-200 items-center justify-center">
                              <Ionicons name="heart" size={24} color="#F43F5E" />
                            </View>
                          )}
                          <View className="absolute top-1 left-1 bg-emerald-500 px-1.5 py-0.5 rounded-md">
                            <Text className="text-[9px] font-black text-white">
                              {isBangla ? 'স্টকে আছে' : 'In Stock'}
                            </Text>
                          </View>
                        </View>

                        <View className="flex-1 justify-between min-h-[76px] py-0.5">
                          <View>
                            <Text
                              numberOfLines={2}
                              className={`text-sm font-bold leading-5 ${
                                isDarkMode ? 'text-slate-100' : 'text-slate-900'
                              }`}
                            >
                              {item.name}
                            </Text>
                            <Text className="text-base font-black text-amber-500 mt-1">
                              ৳{formatAmount(item.price)}
                            </Text>
                          </View>

                          <View className="flex-row items-center gap-2 mt-2">
                            {!item.inStock ? (
                              <View className="flex-1 bg-red-100 border border-red-200 py-1.5 px-3 rounded-lg flex-row items-center justify-center gap-1.5">
                                <Text className="text-[11px] font-black text-red-700">
                                  {isBangla ? 'স্টক শেষ' : 'Out of Stock'}
                                </Text>
                              </View>
                            ) : (
                              <TouchableOpacity
                                activeOpacity={0.8}
                                onPress={() => handleAddToCart(item)}
                                className="flex-1 bg-amber-500 py-1.5 px-3 rounded-lg flex-row items-center justify-center gap-1.5 shadow-sm"
                              >
                                <Ionicons name="cart" size={14} color="#0F172A" />
                                <Text className="text-[11px] font-black text-slate-900">
                                  {isBangla ? 'কার্ট' : 'Add to Cart'}
                                </Text>
                              </TouchableOpacity>
                            )}

                            <TouchableOpacity
                              activeOpacity={0.7}
                              onPress={() => handleRemove(item.id)}
                              className={`p-2 rounded-lg border ${
                                isDarkMode ? 'bg-slate-700 border-slate-600' : 'bg-white border-slate-200'
                              }`}
                              accessibilityLabel="Remove"
                            >
                              <Ionicons name="trash-outline" size={14} color="#F43F5E" />
                            </TouchableOpacity>
                          </View>
                        </View>
                      </View>
                    );
                  })}
                </View>
              )}
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
};
