import React, { useMemo, useState, useEffect } from 'react';
import { View, StyleSheet, useWindowDimensions } from 'react-native';
import { rootNavigate } from '../../navigation/navigationRef';
import { useCategory } from '../../context/CategoryContext';
import { useLanguage } from '../../context/LanguageContext';
import {
  useGetGroceryHomeQuery,
  useGetGroceryCategoriesQuery,
  useGetGroceryProductsQuery,
} from '../../api/rtk/groceryApi';
import { groceryService, GroceryHomeFeed } from '../../api/services/grocery.service';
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
  const { setActiveCategory, setActiveSubCategory } = useCategory();
  const { isBangla } = useLanguage();
  const isBengali = isBangla;
  const { width } = useWindowDimensions();
  const isWideScreen = width >= 840;

  // Live Backend API Queries
  const { data: rtkGroceryData, isLoading: isGroceryLoading } = useGetGroceryHomeQuery();
  const { data: groceryCategories } = useGetGroceryCategoriesQuery();
  const { data: groceryCatalog } = useGetGroceryProductsQuery({ limit: 60 });

  const [localGroceryData, setLocalGroceryData] = useState<GroceryHomeFeed | null>(null);

  // Fallback to direct HTTP groceryService if RTK Query is yet unpopulated or on cache warm-up
  useEffect(() => {
    if (!rtkGroceryData) {
      let isMounted = true;
      groceryService
        .getHome()
        .then((feed) => {
          if (isMounted && feed && (feed.banner || feed.categories || feed.happyHourDeals)) {
            setLocalGroceryData(feed);
          }
        })
        .catch((err) => {
          console.warn('[GroceryPage] Fallback feed error:', err);
        });

      return () => {
        isMounted = false;
      };
    }
  }, [rtkGroceryData]);

  const groceryHomeData = rtkGroceryData || localGroceryData;

  const handleCategoryClick = (catId?: string) => {
    setActiveCategory('grocery');
    setActiveSubCategory(catId || null);
    try {
      rootNavigate('CategoriesTab');
    } catch (e) {}
  };

  // Mapped Live Dynamic Product Lists with safe fallbacks
  const happyHourProducts = useMemo(() => {
    const raw =
      (Array.isArray(groceryHomeData?.happyHourDeals) && groceryHomeData.happyHourDeals.length > 0)
        ? groceryHomeData.happyHourDeals
        : (groceryHomeData?.freshDeals?.items || groceryHomeData?.freshDeals || groceryCatalog?.slice(0, 8));
    return (mapGroceryProducts(raw, isBengali) as unknown as HappyHourProduct[]) || undefined;
  }, [groceryHomeData, groceryCatalog, isBengali]);

  const snacksProducts = useMemo(() => {
    const raw =
      (Array.isArray(groceryHomeData?.snacksNoodles) && groceryHomeData.snacksNoodles.length > 0)
        ? groceryHomeData.snacksNoodles
        : (groceryHomeData?.snacksBeverages || groceryCatalog?.slice(8, 16));
    return (mapGroceryProducts(raw, isBengali) as unknown as SnackProduct[]) || undefined;
  }, [groceryHomeData, groceryCatalog, isBengali]);

  const unileverProducts = useMemo(() => {
    let raw = groceryHomeData?.unileverWeek;
    if (!raw || !raw.length) {
      raw = groceryHomeData?.cleaning;
    }
    if (!raw || !raw.length) {
      raw = (groceryHomeData?.dairyBakery || []).slice(0, 6);
    }
    if (!raw || !raw.length) {
      raw = groceryCatalog?.slice(16, 24);
    }
    return (mapGroceryProducts(raw, isBengali) as unknown as UnileverProduct[]) || undefined;
  }, [groceryHomeData, groceryCatalog, isBengali]);

  const hotTrendingProducts = useMemo(() => {
    const raw =
      (Array.isArray(groceryHomeData?.hotTrending) && groceryHomeData.hotTrending.length > 0)
        ? groceryHomeData.hotTrending
        : (groceryHomeData?.staples || groceryCatalog?.slice(24, 32));
    return (mapGroceryProducts(raw, isBengali) as unknown as HotTrendingProduct[]) || undefined;
  }, [groceryHomeData, groceryCatalog, isBengali]);

  const todaysFeaturedProducts = useMemo(() => {
    const raw =
      (Array.isArray(groceryHomeData?.todayFeatured) && groceryHomeData.todayFeatured.length > 0)
        ? groceryHomeData.todayFeatured
        : (groceryHomeData?.dairyBakery || groceryCatalog?.slice(32, 40));
    return (mapGroceryProducts(raw, isBengali) as unknown as TodaysFeaturedProduct[]) || undefined;
  }, [groceryHomeData, groceryCatalog, isBengali]);

  const freshPicksProducts = useMemo(() => {
    const raw =
      (Array.isArray(groceryHomeData?.freshPicks) && groceryHomeData.freshPicks.length > 0)
        ? groceryHomeData.freshPicks
        : (groceryHomeData?.freshProduce || groceryCatalog?.slice(0, 8));
    return (mapGroceryProducts(raw, isBengali) as unknown as FreshPicksProduct[]) || undefined;
  }, [groceryHomeData, groceryCatalog, isBengali]);

  const dailyEssentialsProducts = useMemo(() => {
    const raw =
      (Array.isArray(groceryHomeData?.dailyEssentials) && groceryHomeData.dailyEssentials.length > 0)
        ? groceryHomeData.dailyEssentials
        : (groceryHomeData?.staples || groceryCatalog?.slice(10, 18));
    return (mapGroceryProducts(raw, isBengali) as unknown as DailyEssentialsProduct[]) || undefined;
  }, [groceryHomeData, groceryCatalog, isBengali]);

  const specialSavingsData = useMemo(() => {
    const settingsFd = groceryHomeData?.settings?.freshDeals || {};
    const rawFd = groceryHomeData?.freshDeals || {};
    const topBanner = rawFd.topBanner || {};

    return {
      title: 'Special Savings!',
      titleBn: 'বিশেষ সঞ্চয়!',
      subtitle: settingsFd.title || rawFd.title || topBanner.title,
      subtitleBn: settingsFd.titleBn || rawFd.titleBn || topBanner.titleBn,
      image: settingsFd.image || topBanner.image || rawFd.image,
      discountUpTo: settingsFd.discountUpTo || rawFd.discountUpTo || 40,
      badge: settingsFd.badge || rawFd.badge || 'BIG SALE',
      badgeBn: settingsFd.badgeBn || rawFd.badgeBn || 'বিশাল ছাড়',
      link: settingsFd.topBannerLink || topBanner.link,
    };
  }, [groceryHomeData]);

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

      {/* 3 & 4. Special Savings & HAPPY HOUR Section (Responsive Row on wide screens, stacked on mobile) */}
      {isWideScreen ? (
        <View className="flex-row items-stretch mx-4 my-6 gap-4">
          <View style={{ width: 310 }}>
            <GrocerySpecialSavings
              data={specialSavingsData}
              noMargin
              onViewAllPress={onViewAllSavingsPress || (() => handleCategoryClick())}
            />
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <GroceryHappyHour
              products={happyHourProducts}
              noMargin
              onAddToCart={onAddToCart}
              onViewAllPress={() => handleCategoryClick()}
            />
          </View>
        </View>
      ) : (
        <>
          {/* 3. Special Savings Promo Card Section */}
          <GrocerySpecialSavings
            data={specialSavingsData}
            onViewAllPress={onViewAllSavingsPress || (() => handleCategoryClick())}
          />

          {/* 4. HAPPY HOUR Flash Deals Section */}
          <GroceryHappyHour
            products={happyHourProducts}
            onAddToCart={onAddToCart}
            onViewAllPress={() => handleCategoryClick()}
          />
        </>
      )}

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
