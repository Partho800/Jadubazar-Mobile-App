import React, { useState, useEffect } from 'react';
import {
  View,
  TouchableOpacity,
  ImageBackground,
  Image,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { AppText as Text } from '../common/AppText';
import { retailService, RetailHomeResponse } from '../../api/services/retail.service';
import { useGetRetailHomeQuery } from '../../api/rtk/retailApi';

// Import sub-components from same Ecommerce folder
import { FeatureGrid } from './FeatureGrid';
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
import { useNavigation } from '@react-navigation/native';
import { useCategory } from '../../context/CategoryContext';
import { TrustBadges } from './TrustBadges';
import { EcommerceSkeleton } from '../common/Skeleton';

interface EcommercePageProps {
  onShopCollectionPress?: () => void;
  onExploreDealsPress?: () => void;
}

export const EcommercePage: React.FC<EcommercePageProps> = ({
  onShopCollectionPress: customShopCollection,
  onExploreDealsPress: customExploreDeals,
}) => {
  const navigation = useNavigation<any>();
  const { setActiveCategory } = useCategory();
  const { isDarkMode } = useTheme();
  const { t, isBangla } = useLanguage();

  const onShopCollectionPress = () => {
    if (customShopCollection) {
      customShopCollection();
    } else {
      setActiveCategory('ecommerce');
      try {
        navigation.navigate('CategoriesTab');
      } catch (e) {}
    }
  };

  const onExploreDealsPress = () => {
    if (customExploreDeals) {
      customExploreDeals();
    } else {
      try {
        navigation.navigate('OffersTab');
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

  const banner = homeData?.banner;

  const heroBgSource = banner?.bgImage ? { uri: banner.bgImage } : undefined;

  const heroBadge = isBangla
    ? banner?.badgeBn || banner?.badge
    : banner?.badge || banner?.badgeBn;

  const heroTitle = isBangla
    ? banner?.titleBn || banner?.title
    : banner?.title || banner?.titleBn;

  const heroSubtitle = isBangla
    ? banner?.subtitleBn || banner?.subtitle
    : banner?.subtitle || banner?.subtitleBn;

  const heroCtaPrimary = isBangla
    ? banner?.ctaPrimary?.labelBn || banner?.ctaPrimary?.label
    : banner?.ctaPrimary?.label || banner?.ctaPrimary?.labelBn;

  const heroCtaSecondary = isBangla
    ? banner?.ctaSecondary?.labelBn || banner?.ctaSecondary?.label
    : banner?.ctaSecondary?.label || banner?.ctaSecondary?.labelBn;

  const reviewsCountText = isBangla
    ? banner?.reviewsCountBn || banner?.reviewsCount
    : banner?.reviewsCount || banner?.reviewsCountBn;

  const reviewsScore = banner?.reviewsScore;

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
      {/* 1. Ecommerce Hero Banner - Dynamic from API */}
      {banner ? (
        <View className="overflow-hidden mb-5 relative">
          <ImageBackground
            source={heroBgSource}
            style={{ width: '100%', minHeight: 440 }}
            imageStyle={{ resizeMode: 'cover' }}
            resizeMode="cover"
          >
            {/* Top Smooth Transition Fade */}
            <LinearGradient
              colors={
                isDarkMode
                  ? ['#0F172A', 'rgba(15,23,42,0.6)', 'transparent']
                  : ['#FFFFFF', 'rgba(255,255,255,0.7)', 'transparent']
              }
              locations={[0, 0.45, 1]}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                height: 55,
                zIndex: 2,
              }}
              pointerEvents="none"
            />

            {/* Soft Contrast Overlay for Readability */}
            <View
              className={`px-5 py-8 items-start justify-center flex-1 ${isDarkMode ? 'bg-slate-950/45' : 'bg-white/20'
                }`}
              style={{ minHeight: 440 }}
            >
              <View className="w-full max-w-[580px]">
                {/* Badges Row */}
                <View className="flex-row items-center gap-2 mb-4 flex-wrap">
                  {heroBadge ? (
                    <View className="self-start bg-white/95 border border-blue-100 px-4 py-1.5 rounded-full shadow-sm">
                      <Text className="text-blue-600 text-xs sm:text-sm font-black tracking-wide">
                        {heroBadge}
                      </Text>
                    </View>
                  ) : null}

                  {/* Promo Offer Badge if provided */}
                  {banner?.showPromoBadge && (
                    <View
                      style={{ backgroundColor: banner.promoBadgeBg || '#2563eb' }}
                      className="self-start px-3 py-1 rounded-full shadow-sm"
                    >
                      <Text className="text-white text-[11px] sm:text-xs font-black tracking-wide">
                        {isBangla
                          ? `${banner.promoBadgePrefixBn || 'সর্বোচ্চ'} ${banner.promoBadgeValueBn || banner.promoBadgeValue} ${banner.promoBadgeSuffixBn || 'ছাড়'}`
                          : `${banner.promoBadgePrefix || 'Up To'} ${banner.promoBadgeValue || '50%'} ${banner.promoBadgeSuffix || 'Off'}`}
                      </Text>
                    </View>
                  )}
                </View>

                {/* Main Headline */}
                {heroTitle ? (
                  <Text
                    className={`text-3xl sm:text-4xl font-black text-left tracking-tight leading-tight mb-3 ${isDarkMode ? 'text-slate-50' : 'text-slate-900'
                      }`}
                  >
                    {heroTitle}
                  </Text>
                ) : null}

                {/* Subtitle / Description */}
                {heroSubtitle ? (
                  <Text
                    className={`text-sm sm:text-base leading-6 text-left max-w-[440px] mb-6 font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'
                      }`}
                  >
                    {heroSubtitle}
                  </Text>
                ) : null}

                {/* Action Buttons */}
                <View className="flex-row items-center justify-start w-full max-w-[480px] gap-2.5 mb-8">
                  {heroCtaPrimary ? (
                    <TouchableOpacity
                      activeOpacity={0.85}
                      onPress={onShopCollectionPress}
                      className="flex-1 h-12 bg-blue-600 flex-row items-center justify-center rounded-full px-2 shadow-lg shadow-blue-600/40 gap-1.5"
                    >
                      <Text className="text-white text-xs sm:text-sm font-black tracking-wide">
                        {heroCtaPrimary}
                      </Text>
                      <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
                    </TouchableOpacity>
                  ) : null}

                  {heroCtaSecondary ? (
                    <TouchableOpacity
                      activeOpacity={0.85}
                      onPress={onExploreDealsPress}
                      className={`flex-1 h-12 flex-row items-center justify-center rounded-full border px-2 shadow-sm ${isDarkMode
                          ? 'bg-slate-800 border-slate-700'
                          : 'bg-white border-slate-200'
                        }`}
                    >
                      <Text
                        className={`text-xs sm:text-sm font-black tracking-wide ${isDarkMode ? 'text-slate-50' : 'text-slate-900'
                          }`}
                      >
                        {heroCtaSecondary}
                      </Text>
                    </TouchableOpacity>
                  ) : null}
                </View>

                {/* Customer Review & Social Proof Section */}
                {reviewsScore ? (
                  <View className="flex-row items-center justify-start gap-2">
                    <View className="flex-row items-center">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Ionicons
                          key={star}
                          name="star"
                          size={14}
                          color="#F59E0B"
                          style={{ marginRight: 2 }}
                        />
                      ))}
                    </View>
                    <Text
                      className={`text-xs font-extrabold ${isDarkMode ? 'text-slate-50' : 'text-slate-900'
                        }`}
                    >
                      {reviewsScore}
                    </Text>
                    {reviewsCountText ? (
                      <Text
                        className={`text-[11px] font-semibold ml-1 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'
                          }`}
                      >
                        ({reviewsCountText})
                      </Text>
                    ) : null}
                  </View>
                ) : null}
              </View>
            </View>
          </ImageBackground>
        </View>
      ) : (
        <View
          style={{ width: '100%', minHeight: 280 }}
          className={`overflow-hidden mb-5 items-center justify-center ${isDarkMode ? 'bg-slate-900/50' : 'bg-slate-100/70'
            }`}
        >
          <ActivityIndicator size="large" color="#2563EB" />
        </View>
      )}

      {/* 2. Trust Badges & Feature Grid */}
      <FeatureGrid />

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

      {/* 14. Trust & Guarantee 2x2 Grid Badges */}
      <TrustBadges />
    </View>
  );
};
