import React, { useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useCategory } from '../../context/CategoryContext';
import { useLanguage } from '../../context/LanguageContext';
import {
  useGetGroceryHomeQuery,
  useGetGroceryCategoriesQuery,
  useGetGroceryProductsQuery,
} from '../../api/rtk/groceryApi';
import { mapGroceryProducts } from '../../utils/groceryAdapter';
import { GroceryHero } from './GroceryHero';
import { GroceryShopByCategory } from './GroceryShopByCategory';
import { GrocerySpecialSavings } from './GrocerySpecialSavings';
import { GroceryHappyHour, HappyHourProduct } from './GroceryHappyHour';
import { GrocerySnacksNoodles, SnackProduct } from './GrocerySnacksNoodles';
import { GroceryUnileverWeek, UnileverProduct } from './GroceryUnileverWeek';
import { GroceryBestDealsBanner } from './GroceryBestDealsBanner';
import { GroceryHotTrending, HotTrendingProduct } from './GroceryHotTrending';
import { GroceryTodaysFeatured, TodaysFeaturedProduct } from './GroceryTodaysFeatured';
import { GroceryMeatFishBanners } from './GroceryMeatFishBanners';
import { GroceryEssentialsBanner } from './GroceryEssentialsBanner';
import { GroceryVegFruitsOffers } from './GroceryVegFruitsOffers';
import { GroceryFreshPicks, FreshPicksProduct } from './GroceryFreshPicks';
import { GroceryDailyEssentials, DailyEssentialsProduct } from './GroceryDailyEssentials';
import { GroceryTrustBadges } from './GroceryTrustBadges';
import { GrocerySkeleton } from '../common/Skeleton';

interface GroceryPageProps {
  onShopNowPress?: () => void;
  onExploreDealsPress?: () => void;
  onCategoryPress?: (categoryId: string) => void;
  onViewAllSavingsPress?: () => void;
  onAddToCart?: (product: any) => void;
  onBestDealsBannerPress?: () => void;
  onMeatBannerPress?: () => void;
  onFishBannerPress?: () => void;
  onEssentialsPress?: () => void;
  onShopVegPress?: () => void;
  onExploreFruitsPress?: () => void;
}

export const GroceryPage: React.FC<GroceryPageProps> = ({
  onShopNowPress,
  onExploreDealsPress,
  onCategoryPress,
  onViewAllSavingsPress,
  onAddToCart,
  onBestDealsBannerPress,
  onMeatBannerPress,
  onFishBannerPress,
  onEssentialsPress,
  onShopVegPress,
  onExploreFruitsPress,
}) => {
  const navigation = useNavigation<any>();
  const { setActiveCategory, setActiveSubCategory } = useCategory();
  const { isBangla } = useLanguage();
  const isBengali = isBangla;

  // Live Backend API Queries
  const { data: groceryHomeData, isLoading: isGroceryLoading } = useGetGroceryHomeQuery();
  const { data: groceryCategories } = useGetGroceryCategoriesQuery();
  const { data: groceryCatalog } = useGetGroceryProductsQuery({ limit: 60 });

  const handleCategoryClick = (catId?: string) => {
    setActiveCategory('grocery');
    setActiveSubCategory(catId || null);
    try {
      navigation.navigate('CategoriesTab');
    } catch (e) {}
  };

  // Mapped Live Dynamic Product Lists
  const happyHourProducts = useMemo(() => {
    const raw = groceryHomeData?.happyHourDeals || groceryHomeData?.freshDeals;
    return (mapGroceryProducts(raw, isBengali) as unknown as HappyHourProduct[]) || undefined;
  }, [groceryHomeData, isBengali]);

  const snacksProducts = useMemo(() => {
    const raw = groceryHomeData?.snacksNoodles || groceryHomeData?.snacksBeverages;
    return (mapGroceryProducts(raw, isBengali) as unknown as SnackProduct[]) || undefined;
  }, [groceryHomeData, isBengali]);

  const unileverProducts = useMemo(() => {
    let raw = groceryHomeData?.unileverWeek;
    if (!raw || !raw.length) {
      raw = groceryHomeData?.cleaning;
    }
    if (!raw || !raw.length) {
      // Fallback from catalog products (cleaning/household or dairy)
      raw = groceryCatalog?.slice(10, 18);
    }
    return (mapGroceryProducts(raw, isBengali) as unknown as UnileverProduct[]) || undefined;
  }, [groceryHomeData, groceryCatalog, isBengali]);

  const hotTrendingProducts = useMemo(() => {
    const raw = groceryHomeData?.hotTrending || groceryHomeData?.staples;
    return (mapGroceryProducts(raw, isBengali) as unknown as HotTrendingProduct[]) || undefined;
  }, [groceryHomeData, isBengali]);

  const todaysFeaturedProducts = useMemo(() => {
    const raw = groceryHomeData?.todayFeatured || groceryHomeData?.dairyBakery;
    return (mapGroceryProducts(raw, isBengali) as unknown as TodaysFeaturedProduct[]) || undefined;
  }, [groceryHomeData, isBengali]);

  const freshPicksProducts = useMemo(() => {
    const raw = groceryHomeData?.freshPicks || groceryHomeData?.freshProduce;
    return (mapGroceryProducts(raw, isBengali) as unknown as FreshPicksProduct[]) || undefined;
  }, [groceryHomeData, isBengali]);

  const dailyEssentialsProducts = useMemo(() => {
    const raw = groceryHomeData?.dailyEssentials || groceryHomeData?.staples;
    return (mapGroceryProducts(raw, isBengali) as unknown as DailyEssentialsProduct[]) || undefined;
  }, [groceryHomeData, isBengali]);

  if (isGroceryLoading && !groceryHomeData) {
    return <GrocerySkeleton />;
  }

  return (
    <View style={styles.container}>
      {/* 1. Full-Width Grocery Hero Section */}
      <GroceryHero
        banner={groceryHomeData?.banner}
        onShopNowPress={onShopNowPress || (() => handleCategoryClick())}
        onExploreDealsPress={onExploreDealsPress || (() => handleCategoryClick())}
      />

      {/* 2. Shop By Category Horizontal Section */}
      <GroceryShopByCategory
        categories={groceryHomeData?.categories || groceryCategories}
        onCategoryPress={(catId) => {
          if (onCategoryPress) onCategoryPress(catId);
          handleCategoryClick(catId);
        }}
        onAllCategoriesPress={() => handleCategoryClick()}
      />

      {/* 3. Special Savings Promo Card Section */}
      <GrocerySpecialSavings
        data={groceryHomeData?.settings?.freshDeals || groceryHomeData?.bestDealsBanner}
        onViewAllPress={onViewAllSavingsPress || (() => handleCategoryClick())}
      />

      {/* 4. HAPPY HOUR Flash Deals Section */}
      <GroceryHappyHour
        products={happyHourProducts}
        onAddToCart={onAddToCart}
        onViewAllPress={() => handleCategoryClick()}
      />

      {/* 5. SNACKS, NOODLES & MORE Section */}
      <GrocerySnacksNoodles
        products={snacksProducts}
        onAddToCart={onAddToCart}
        onViewAllPress={() => handleCategoryClick('Snacks & Biscuits')}
      />

      {/* 6. UNILEVER WEEK Section */}
      <GroceryUnileverWeek
        products={unileverProducts}
        onAddToCart={onAddToCart}
        onViewAllPress={() => handleCategoryClick('Household & Cleaning')}
      />

      {/* 7. Best Deals Banner Section (Only Image with 15px radius) */}
      <GroceryBestDealsBanner
        banner={groceryHomeData?.bestDealsBanner}
        onPress={onBestDealsBannerPress || (() => handleCategoryClick())}
      />

      {/* 8. HOT & TRENDING RIGHT NOW Section */}
      <GroceryHotTrending
        products={hotTrendingProducts}
        onAddToCart={onAddToCart}
        onViewAllPress={() => handleCategoryClick()}
      />

      {/* 9. TODAY'S FEATURED FINDS Dark Section */}
      <GroceryTodaysFeatured
        products={todaysFeaturedProducts}
        onAddToCart={onAddToCart}
        onViewAllPress={() => handleCategoryClick()}
      />

      {/* 10. FRESH MEAT & FRESH FISH Promo Banners Section */}
      <GroceryMeatFishBanners
        banners={groceryHomeData?.showcaseBanners}
        onMeatPress={onMeatBannerPress || (() => handleCategoryClick('Fish & Meat'))}
        onFishPress={onFishBannerPress || (() => handleCategoryClick('Fish & Meat'))}
      />

      {/* 11. STOCK UP ON ESSENTIALS Pantry Staples Banner */}
      <GroceryEssentialsBanner
        banner={groceryHomeData?.showcaseBanners?.essentialsBanner}
        onPress={onEssentialsPress || (() => handleCategoryClick())}
      />

      {/* 12. FRESH VEGETABLES & FRESH FRUITS Offers Cards */}
      <GroceryVegFruitsOffers
        offers={groceryHomeData?.promoBanners}
        onShopVegPress={onShopVegPress || (() => handleCategoryClick('Fresh Vegetables'))}
        onExploreFruitsPress={onExploreFruitsPress || (() => handleCategoryClick('Fresh Fruits'))}
      />

      {/* 13. FRESH PICKS Section */}
      <GroceryFreshPicks
        products={freshPicksProducts}
        onAddToCart={onAddToCart}
        onViewAllPress={() => handleCategoryClick('Fresh Vegetables')}
      />

      {/* 14. DAILY ESSENTIALS Section */}
      <GroceryDailyEssentials
        products={dailyEssentialsProducts}
        onAddToCart={onAddToCart}
        onViewAllPress={() => handleCategoryClick('Atta, Maida & Suji')}
      />

      {/* 15. TRUST BADGES Section (2 Cards Per Line Grid) */}
      <GroceryTrustBadges />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
  },
});
