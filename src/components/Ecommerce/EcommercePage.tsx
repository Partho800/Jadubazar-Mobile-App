import React, { useState, useEffect } from 'react';
import {
  View,
  TouchableOpacity,
  Image,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { AppText as Text } from '../common/AppText';
import { retailService, RetailHomeResponse } from '../../api/services/retail.service';
import { useGetRetailHomeQuery } from '../../api/rtk/retailApi';

// Import sub-components from same Ecommerce folder
import { EcommerceHeroCarousel } from './EcommerceHeroCarousel';
import { FlashDeal } from './FlashDeal';
import { ShopByCategory } from './ShopByCategory';
import { SmartElectronics } from './SmartElectronics';
import { TrendyFashion } from './TrendyFashion';
import { NewArrivals } from './NewArrivals';
import { FlashSaleBanner } from './FlashSaleBanner';
import { SummerCollectionBanner } from './SummerCollectionBanner';
import { BeautyCosmetics } from './BeautyCosmetics';
import { BestSellers } from './BestSellers';
import { WatchesAccessories } from './WatchesAccessories';
import { HomeDecor } from './HomeDecor';
import { rootNavigate } from '../../navigation/navigationRef';
import { useCategory } from '../../context/CategoryContext';
import { EcommerceSkeleton } from '../common/Skeleton';

interface EcommercePageProps {
  onShopCollectionPress?: () => void;
  onExploreDealsPress?: () => void;
}

export const EcommercePage: React.FC<EcommercePageProps> = ({
  onShopCollectionPress: customShopCollection,
  onExploreDealsPress: customExploreDeals,
}) => {
  const { setActiveCategory } = useCategory();
  const { isDarkMode } = useTheme();
  const { t, isBangla } = useLanguage();

  const onShopCollectionPress = () => {
    if (customShopCollection) {
      customShopCollection();
    } else {
      setActiveCategory('ecommerce');
      try {
        rootNavigate('CategoriesTab');
      } catch (e) {}
    }
  };

  const onExploreDealsPress = () => {
    if (customExploreDeals) {
      customExploreDeals();
    } else {
      try {
        rootNavigate('OffersTab');
      } catch (e) {}
    }
  };
  const { data: rtkHomeData, isLoading: isRtkLoading } = useGetRetailHomeQuery();
  const [localHomeData, setLocalHomeData] = useState<RetailHomeResponse | null>(null);

  const hasValidRtkData = Boolean(
    rtkHomeData &&
    rtkHomeData.banner &&
    (rtkHomeData.flashDeals?.items?.length || rtkHomeData.categories?.length || rtkHomeData.gadgets?.length)
  );

  const homeData = hasValidRtkData ? rtkHomeData : (localHomeData || rtkHomeData);

  useEffect(() => {
    if (!hasValidRtkData) {
      let isMounted = true;
      retailService
        .getHome()
        .then((data) => {
          if (isMounted && data) {
            setLocalHomeData(data);
          }
        })
        .catch((err) => {
          console.warn('[EcommercePage] Fallback fetch warning:', err);
        });

      return () => {
        isMounted = false;
      };
    }
  }, [hasValidRtkData]);

  const sections = homeData?.sectionsConfig;

  const gadgetTitle = isBangla
    ? sections?.gadgetSection?.titleBn || sections?.gadgetSection?.title
    : sections?.gadgetSection?.title || sections?.gadgetSection?.titleBn;

  const fashionTitle = isBangla
    ? sections?.trendyFashion?.titleBn || sections?.trendyFashion?.title
    : sections?.trendyFashion?.title || sections?.trendyFashion?.titleBn;

  const newArrivalsTitle = isBangla
    ? sections?.newArrivals?.titleBn || sections?.newArrivals?.title
    : sections?.newArrivals?.title || sections?.newArrivals?.titleBn;

  const beautyTitle = isBangla
    ? sections?.beautyProducts?.titleBn || sections?.beautyProducts?.title
    : sections?.beautyProducts?.title || sections?.beautyProducts?.titleBn;

  const bestSellersTitle = isBangla
    ? sections?.bestSellers?.titleBn || sections?.bestSellers?.title
    : sections?.bestSellers?.title || sections?.bestSellers?.titleBn;

  const accessoriesTitle = isBangla
    ? sections?.accessoriesSection?.titleBn || sections?.accessoriesSection?.title
    : sections?.accessoriesSection?.title || sections?.accessoriesSection?.titleBn;

  const homeDecorTitle = isBangla
    ? sections?.homeDecoration?.titleBn || sections?.homeDecoration?.title
    : sections?.homeDecoration?.title || sections?.homeDecoration?.titleBn;

  const categoriesTitle = isBangla
    ? sections?.categoriesSection?.titleBn || sections?.categoriesSection?.title
    : sections?.categoriesSection?.title || sections?.categoriesSection?.titleBn;

  if (!homeData && isRtkLoading) {
    return <EcommerceSkeleton />;
  }

  return (
    <View className="flex-1">
      {/* 1. Ecommerce Hero Carousel (Only Images from API) */}
      <EcommerceHeroCarousel bannerData={homeData?.banner} homeData={homeData} />

      {/* 3. Flash Deal Live Section */}
      <FlashDeal
        items={homeData?.flashDeals?.items}
        title={isBangla ? homeData?.flashDeals?.titleBn : homeData?.flashDeals?.title}
        countdown={homeData?.flashDeals?.countdown}
      />

      {/* 4. Shop By Category 2x2 Grid Section */}
      <ShopByCategory
        categories={homeData?.categories}
        title={categoriesTitle}
      />

      {/* 5. Smart Electronics & Gadgets Section */}
      <SmartElectronics
        items={homeData?.gadgets}
        title={gadgetTitle}
      />

      {/* 6. Trendy Fashion & Apparel Section */}
      <TrendyFashion
        items={homeData?.fashion}
        title={fashionTitle}
      />

      {/* 7. New Arrivals Section */}
      <NewArrivals
        items={homeData?.newArrivals}
        title={newArrivalsTitle}
      />

      {/* 8. Flash Sale Banner Section */}
      <FlashSaleBanner
        banner={homeData?.topBanner?.banner1}
        onShopSalePress={onExploreDealsPress}
      />

      {/* 9. Summer 2025 Promo Collection Banner Section */}
      <SummerCollectionBanner
        banner={homeData?.topBanner?.banner2}
        onShopCollectionPress={onShopCollectionPress}
      />

      {/* 10. Beauty, Skincare & Cosmetics Section */}
      <BeautyCosmetics
        items={homeData?.beauty}
        title={beautyTitle}
      />

      {/* 11. Best Sellers Vertical Stacked Section */}
      <BestSellers
        items={homeData?.bestSellers}
        title={bestSellersTitle}
      />

      {/* 12. Watches, Sunglasses & Accessories Section */}
      <WatchesAccessories
        items={homeData?.accessories}
        title={accessoriesTitle}
      />

      {/* 13. Home Decor & Cozy Living Section */}
      <HomeDecor
        items={homeData?.homeDecoration}
        title={homeDecorTitle}
      />
    </View>
  );
};
