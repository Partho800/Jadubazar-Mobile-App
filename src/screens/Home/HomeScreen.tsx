import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Animated,
  Dimensions,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { Header } from '../../components/common/Header/Header';
import { HeaderLogo } from '../../components/common/Header/HeaderLogo';
import { EcommercePage } from '../../components/Ecommerce/EcommercePage';
import {
  EcommerceStickyCategoryBar,
  STICKY_CATEGORY_BAR_HEIGHT,
} from '../../components/Ecommerce/EcommerceStickyCategoryBar';
import { GroceryPage } from '../../components/Grocery/GroceryPage';
import { FoodDeliveryPage } from '../../components/FoodDelivery/FoodDeliveryPage';
import { PharmacyPage } from '../../components/Pharmacy/PharmacyPage';
import { ServicesPage } from '../../components/Services/ServicesPage';
import { ProductDetailView } from '../../components/product/ProductDetailView';
import { ServiceDetailView } from '../../components/Services/ServiceDetailView';
import { useTheme } from '../../context/ThemeContext';
import { useProduct } from '../../context/ProductContext';
import { useService } from '../../context/ServiceContext';
import { useCategory, CATEGORY_COLORS } from '../../context/CategoryContext';
import { useScrollNotifier } from '../../context/ScrollContext';
import { useMenuDrawer } from '../../context/MenuDrawerContext';
import { rootNavigate } from '../../navigation/navigationRef';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

type CategoryKey = 'ecommerce' | 'grocery' | 'food' | 'pharmacy' | 'services';

// Heavy pages rendered once and kept alive in memory
const EcommercePageMemo  = React.memo(EcommercePage);
const GroceryPageMemo    = React.memo(GroceryPage);
const FoodPageMemo       = React.memo(FoodDeliveryPage);
const PharmacyPageMemo   = React.memo(PharmacyPage);
const ServicesPageMemo   = React.memo(ServicesPage);

const HOME_TOP_BAR_HEIGHT = 54;

export const HomeScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { theme, isDarkMode } = useTheme();
  const { selectedProduct, closeProductDetails } = useProduct();
  const { selectedService, closeServiceDetails } = useService();
  const { activeCategory, setActiveCategory } = useCategory();
  const { notifyScroll } = useScrollNotifier();
  const { openMenuDrawer } = useMenuDrawer();

  const scrollViewRef = useRef<any>(null);
  const lastScrollY = useRef(0);
  const isMenuVisibleRef = useRef(true);
  const menuTranslateY = useRef(new Animated.Value(0)).current;

  const setStickyMenuVisible = useCallback(
    (visible: boolean) => {
      if (isMenuVisibleRef.current === visible) return;
      isMenuVisibleRef.current = visible;
      Animated.timing(menuTranslateY, {
        toValue: visible ? 0 : -(STICKY_CATEGORY_BAR_HEIGHT + HOME_TOP_BAR_HEIGHT + 6),
        duration: visible ? 180 : 200,
        useNativeDriver: true,
      }).start();
    },
    [menuTranslateY]
  );

  const handleCategoryChange = useCallback(
    (catId: string) => {
      if (catId === activeCategory && !selectedProduct && !selectedService) return;

      if (selectedProduct) closeProductDetails();
      if (selectedService) closeServiceDetails();

      // Instantly switch category tab (0ms immediate response)
      lastScrollY.current = 0;
      setStickyMenuVisible(true);
      setActiveCategory(catId);
      scrollViewRef.current?.scrollTo({ y: 0, animated: false });
    },
    [activeCategory, selectedProduct, selectedService, closeProductDetails, closeServiceDetails, setActiveCategory, setStickyMenuVisible]
  );

  const handleShopCollection = useCallback(() => {
    try {
      navigation.navigate('CategoriesTab');
    } catch (e) {
      console.warn('Navigation error:', e);
    }
  }, [navigation]);

  const handleExploreDeals = useCallback(() => {
    try {
      navigation.navigate('OffersTab');
    } catch (e) {
      console.warn('Navigation error:', e);
    }
  }, [navigation]);

  useEffect(() => {
    if (selectedProduct || selectedService) {
      scrollViewRef.current?.scrollTo({ y: 0, animated: false });
    }
  }, [selectedProduct, selectedService]);

  const showDetailView = !!selectedProduct || !!selectedService;
  const isCategoryHome = !showDetailView;
  const isActive = (cat: CategoryKey) => activeCategory === cat && !showDetailView;
  const catColor = CATEGORY_COLORS[activeCategory] || '#2563EB';

  useEffect(() => {
    if (isCategoryHome) {
      lastScrollY.current = 0;
      setStickyMenuVisible(true);
    }
  }, [activeCategory, isCategoryHome, setStickyMenuVisible]);

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {isCategoryHome ? (
        <SafeAreaView edges={['top']} style={{ backgroundColor: theme.background, zIndex: 60 }} />
      ) : (
        <Header />
      )}

      <View style={styles.contentWrapper}>
        {isCategoryHome && (
          <Animated.View
            style={[
              styles.stickyCategoryWrapper,
              { transform: [{ translateY: menuTranslateY }] },
            ]}
          >
            <View
              style={{
                height: HOME_TOP_BAR_HEIGHT,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: 16,
                backgroundColor: theme.background,
              }}
            >
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => scrollViewRef.current?.scrollTo({ y: 0, animated: true })}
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
            <EcommerceStickyCategoryBar onSelectCategory={handleCategoryChange} />
          </Animated.View>
        )}

        <ScrollView
          ref={scrollViewRef}
          style={{ flex: 1 }}
          contentContainerStyle={[
            styles.scrollContent,
            isCategoryHome ? { paddingTop: STICKY_CATEGORY_BAR_HEIGHT + HOME_TOP_BAR_HEIGHT } : null,
          ]}
          showsVerticalScrollIndicator={false}
          removeClippedSubviews={false}
          keyboardShouldPersistTaps="handled"
          nestedScrollEnabled={true}
          onScroll={(e) => {
            const { contentOffset, layoutMeasurement, contentSize } = e.nativeEvent;
            const currentY = contentOffset.y;
            notifyScroll(currentY, layoutMeasurement.height);

            if (isCategoryHome) {
              const dy = currentY - lastScrollY.current;
              const isAtBottomBounce =
                Boolean(contentSize?.height) &&
                currentY + layoutMeasurement.height >= contentSize.height - 12;

              if (currentY <= 10) {
                setStickyMenuVisible(true);
              } else if (dy > 6 && currentY > 36) {
                setStickyMenuVisible(false);
              } else if (dy < -4 && !isAtBottomBounce) {
                setStickyMenuVisible(true);
              }
              lastScrollY.current = currentY;
            }
          }}
          scrollEventThrottle={16}
        >

          {/* Product / Service Detail View */}
          {selectedProduct && <ProductDetailView />}
          {selectedService && <ServiceDetailView />}

          {/* Category Page Container */}
          {!showDetailView && (
            <View style={{ flex: 1 }}>
              {activeCategory === 'ecommerce' && (
                <EcommercePageMemo
                  onShopCollectionPress={handleShopCollection}
                  onExploreDealsPress={handleExploreDeals}
                />
              )}
              {activeCategory === 'grocery' && (
                <GroceryPageMemo
                  onShopNowPress={handleShopCollection}
                  onExploreDealsPress={handleExploreDeals}
                />
              )}
              {activeCategory === 'food' && <FoodPageMemo />}
              {activeCategory === 'pharmacy' && <PharmacyPageMemo />}
              {activeCategory === 'services' && <ServicesPageMemo />}
            </View>
          )}
        </ScrollView>
      </View>
    </View>
  );
};

// Premium, super fast Skeleton & Spinner component
const FastCategorySkeleton: React.FC<{ color: string; isDarkMode: boolean; theme: any }> = ({
  color,
  isDarkMode,
}) => {
  const cardBg = isDarkMode ? '#1E293B' : '#F1F5F9';

  return (
    <View style={styles.skeletonContainer}>
      {/* Top Banner Skeleton with Spinner */}
      <View style={[styles.skeletonBanner, { backgroundColor: cardBg }]}>
        <ActivityIndicator size="large" color={color} />
      </View>

      {/* Grid Items Skeleton */}
      <View style={styles.skeletonGrid}>
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <View
            key={i}
            style={[
              styles.skeletonCard,
              { backgroundColor: cardBg, borderColor: isDarkMode ? '#334155' : '#E2E8F0' },
            ]}
          >
            <View style={[styles.skeletonCircle, { backgroundColor: color + '22' }]} />
            <View style={[styles.skeletonLine, { backgroundColor: isDarkMode ? '#334155' : '#CBD5E1' }]} />
          </View>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  contentWrapper: {
    flex: 1,
    position: 'relative',
    overflow: 'hidden',
  },
  stickyCategoryWrapper: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 50,
    elevation: 6,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 120,
  },
  skeletonContainer: {
    padding: 16,
    gap: 16,
    flex: 1,
  },
  skeletonBanner: {
    width: '100%',
    height: 180,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  skeletonGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'space-between',
    marginTop: 8,
  },
  skeletonCard: {
    width: (SCREEN_WIDTH - 44) / 3,
    height: 100,
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    gap: 8,
  },
  skeletonCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  skeletonLine: {
    width: '70%',
    height: 10,
    borderRadius: 5,
  },
});
