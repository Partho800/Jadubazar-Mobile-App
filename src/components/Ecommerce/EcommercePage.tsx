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
import { apiRequest } from '../../api/client';
import { resolveImageUrl } from '../../api/config';

// Import sub-components from same Ecommerce folder
import { EcommerceHeroCarousel } from './EcommerceHeroCarousel';
import { FavouriteCategoriesCarousel } from './FavouriteCategoriesCarousel';
import { FlashDeal } from './FlashDeal';
import { WeekdayDeals } from './WeekdayDeals';
import { PromoSingleBanner } from './PromoSingleBanner';
import { ProductDealCarousel, DealCarouselProduct } from './ProductDealCarousel';
import { EcommerceBottomShowcase } from './EcommerceBottomShowcase';
import { ecommerceData } from '../../data/productsData';

const HIMALAYA_PRODUCTS: DealCarouselProduct[] = [
  {
    id: 'him-1',
    name: 'Himalaya Brightening Vita...',
    discountAmount: '৳99',
    unit: 'Per Piece',
    originalPrice: '৳220',
    salePrice: '৳121',
    salePriceNumber: 121,
    image: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=300&q=80',
    brand: 'Himalaya',
  },
  {
    id: 'him-2',
    name: 'Himalaya Purifying Neem Face Wash ...',
    discountAmount: '৳70',
    unit: 'Per Piece',
    originalPrice: '৳299',
    salePrice: '৳229',
    salePriceNumber: 229,
    image: 'https://images.unsplash.com/photo-1556228722-d0b71e16447c?auto=format&fit=crop&w=300&q=80',
    brand: 'Himalaya',
  },
  {
    id: 'him-3',
    name: 'Himalaya Anti-Dandruff Soothin...',
    badges: ['B1G1', 'New'],
    unit: 'Per Piece',
    salePrice: '৳270',
    salePriceNumber: 270,
    image: 'https://images.unsplash.com/photo-1535585209827-a15fcdbc4c2d?auto=format&fit=crop&w=300&q=80',
    brand: 'Himalaya',
  },
  {
    id: 'him-4',
    name: 'Himalaya Natural Glow Kesar Cream',
    discountAmount: '৳45',
    unit: 'Per Piece',
    originalPrice: '৳195',
    salePrice: '৳150',
    salePriceNumber: 150,
    image: 'https://images.unsplash.com/photo-1608248597359-009772c91836?auto=format&fit=crop&w=300&q=80',
    brand: 'Himalaya',
  },
  {
    id: 'him-5',
    name: 'Himalaya Purifying Neem Scrub 100gm',
    discountAmount: '৳60',
    unit: 'Per Piece',
    originalPrice: '৳260',
    salePrice: '৳200',
    salePriceNumber: 200,
    image: 'https://images.unsplash.com/photo-1571781926291-c477ebfd024b?auto=format&fit=crop&w=300&q=80',
    brand: 'Himalaya',
  },
];

const TRENDING_PRODUCTS: DealCarouselProduct[] = [
  {
    id: 'trend-1',
    name: 'AMA Full Cream Milk Powder 1kg',
    badges: ['Top Seller'],
    discountAmount: '৳125',
    unit: 'Per Piece',
    originalPrice: '৳870',
    salePrice: '৳745',
    salePriceNumber: 745,
    image: 'https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=300&q=80',
    brand: 'AMA',
  },
  {
    id: 'trend-2',
    name: 'Ispahani Mirzapore Bestleaf 400gm (...',
    badges: ['Most Picked'],
    discountAmount: '৳10',
    unit: 'Per Piece',
    originalPrice: '৳248',
    salePrice: '৳238',
    salePriceNumber: 238,
    image: 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=300&q=80',
    brand: 'Ispahani',
  },
  {
    id: 'trend-3',
    name: 'Seylon Family Blend Tea 400gm',
    badges: ['Most Picked'],
    discountAmount: '৳40',
    unit: 'Per Piece',
    originalPrice: '৳245',
    salePrice: '৳205',
    salePriceNumber: 205,
    image: 'https://images.unsplash.com/photo-1597481499750-3e6b22637e12?auto=format&fit=crop&w=300&q=80',
    brand: 'Seylon',
  },
  {
    id: 'trend-4',
    name: 'Dano Power Full Cream Milk Powder 1kg',
    badges: ['Top Seller'],
    discountAmount: '৳50',
    unit: 'Per Piece',
    originalPrice: '৳890',
    salePrice: '৳840',
    salePriceNumber: 840,
    image: 'https://images.unsplash.com/photo-1528750997573-59b89d56f4f7?auto=format&fit=crop&w=300&q=80',
    brand: 'Dano',
  },
  {
    id: 'trend-5',
    name: 'Teer Fortified Soybean Oil 5L',
    badges: ['Most Picked'],
    discountAmount: '৳65',
    unit: 'Per Piece',
    originalPrice: '৳860',
    salePrice: '৳795',
    salePriceNumber: 795,
    image: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=300&q=80',
    brand: 'Teer',
  },
];

const TODAYS_FEATURED_PRODUCTS: DealCarouselProduct[] = [
  {
    id: 'feat-1',
    name: 'Seylon Family Blend Tea 400gm',
    discountAmount: '৳40',
    badges: ['Most Picked'],
    unit: 'Per Piece',
    originalPrice: '৳245',
    salePrice: '৳205',
    salePriceNumber: 205,
    image: 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=300&q=80',
    brand: 'Seylon',
  },
  {
    id: 'feat-2',
    name: 'Davidoff Espresso Coffee 90(±)10gm',
    unit: 'Per Piece',
    salePrice: '৳1,199',
    salePriceNumber: 1199,
    image: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=300&q=80',
    brand: 'Davidoff',
  },
  {
    id: 'feat-3',
    name: 'Dano Daily Pusti Milk Powder 500g...',
    discountAmount: '৳20',
    badges: ['Most Picked'],
    unit: 'Per Piece',
    originalPrice: '৳410',
    salePrice: '৳390',
    salePriceNumber: 390,
    image: 'https://images.unsplash.com/photo-1563636619-e9143da7973b?auto=format&fit=crop&w=300&q=80',
    brand: 'Dano',
  },
  {
    id: 'feat-4',
    name: 'Dabur Pure Honey 500g Glass Jar',
    discountAmount: '৳90',
    badges: ['Top Seller'],
    unit: 'Per Piece',
    originalPrice: '৳980',
    salePrice: '৳890',
    salePriceNumber: 890,
    image: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=300&q=80',
    brand: 'Dabur',
  },
  {
    id: 'feat-5',
    name: 'Horlicks Health Drink Classic Malt 500g',
    discountAmount: '৳60',
    badges: ['Most Picked'],
    unit: 'Per Piece',
    originalPrice: '৳600',
    salePrice: '৳540',
    salePriceNumber: 540,
    image: 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=300&q=80',
    brand: 'Horlicks',
  },
];

const SPICE_COOKING_PRODUCTS: DealCarouselProduct[] = [
  {
    id: 'sp-1',
    name: 'Radhuni Cumin (Jeera) Powder 100gm',
    badges: ['Most Picked'],
    unit: 'Per Piece',
    salePrice: '৳160',
    salePriceNumber: 160,
    image: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=300&q=80',
    brand: 'Radhuni',
  },
  {
    id: 'sp-2',
    name: 'ACI Pure Coriander (Dhonia) Powder 200gm',
    discountAmount: '৳30',
    badges: ['Most Picked'],
    unit: 'Per Piece',
    originalPrice: '৳110',
    salePrice: '৳80',
    salePriceNumber: 80,
    image: 'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?auto=format&fit=crop&w=300&q=80',
    brand: 'ACI Pure',
  },
  {
    id: 'sp-3',
    name: 'Radhuni Turmeric (Holud) Powder 200gm',
    badges: ['Most Picked'],
    unit: 'Per Piece',
    salePrice: '৳130',
    salePriceNumber: 130,
    image: 'https://images.unsplash.com/photo-1615485500704-8e990f9900f7?auto=format&fit=crop&w=300&q=80',
    brand: 'Radhuni',
  },
  {
    id: 'sp-4',
    name: 'Pran Premium Chilli Powder Jar 200gm',
    discountAmount: '৳25',
    badges: ['Top Seller'],
    unit: 'Per Piece',
    originalPrice: '৳175',
    salePrice: '৳150',
    salePriceNumber: 150,
    image: 'https://images.unsplash.com/photo-1509358271058-acd22cc93898?auto=format&fit=crop&w=300&q=80',
    brand: 'Pran',
  },
  {
    id: 'sp-5',
    name: 'Radhuni Meat Curry Masala 100gm',
    badges: ['Most Picked'],
    unit: 'Per Piece',
    salePrice: '৳95',
    salePriceNumber: 95,
    image: 'https://images.unsplash.com/photo-1505253758473-96b3015f240a?auto=format&fit=crop&w=300&q=80',
    brand: 'Radhuni',
  },
];

const BODY_SPRAY_PRODUCTS: DealCarouselProduct[] = [
  {
    id: 'bs-1',
    name: 'Ossum Perfumed Body Mist Pleasure 115ml',
    unit: 'Per Piece',
    salePrice: '৳699',
    salePriceNumber: 699,
    image: 'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&w=300&q=80',
    brand: 'Ossum',
  },
  {
    id: 'bs-2',
    name: 'Enchanteur Alluring Body Mist 150ml',
    discountAmount: '৳51',
    unit: 'Per Piece',
    originalPrice: '৳450',
    salePrice: '৳399',
    salePriceNumber: 399,
    image: 'https://images.unsplash.com/photo-1547887537-6158d64c35b3?auto=format&fit=crop&w=300&q=80',
    brand: 'Enchanteur',
  },
  {
    id: 'bs-3',
    name: 'Fogg Fine Brazil.Burst Body Spray 150ml',
    unit: 'Per Piece',
    salePrice: '৳525',
    salePriceNumber: 525,
    image: 'https://images.unsplash.com/photo-1523293182086-7651a899d37f?auto=format&fit=crop&w=300&q=80',
    brand: 'Fogg',
  },
  {
    id: 'bs-4',
    name: 'Wild Stone Code Steel Body Perfume 120ml',
    discountAmount: '৳70',
    badges: ['Top Seller'],
    unit: 'Per Piece',
    originalPrice: '৳450',
    salePrice: '৳380',
    salePriceNumber: 380,
    image: 'https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=300&q=80',
    brand: 'Wild Stone',
  },
  {
    id: 'bs-5',
    name: 'Axe Dark Temptation Deodorant Spray 150ml',
    badges: ['Most Picked'],
    unit: 'Per Piece',
    salePrice: '৳420',
    salePriceNumber: 420,
    image: 'https://images.unsplash.com/photo-1616949755610-8c9bbc08f138?auto=format&fit=crop&w=300&q=80',
    brand: 'Axe',
  },
];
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
import { SectionTopBanner } from '../common/SectionTopBanner';
import { useVerticalSectionBanners } from '../../hooks/useVerticalSectionBanners';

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
  const { isSectionVisible, getSectionBanner } = useVerticalSectionBanners('retail');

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
  const [recommendedSection, setRecommendedSection] = useState<{
    items?: any[];
    sectionEnabled?: boolean;
    sectionBanner?: { image?: string; link?: string } | null;
    sectionMeta?: { title?: string; titleBn?: string };
  } | null>(null);
  const [weekdayDealsSection, setWeekdayDealsSection] = useState<{
    items?: any[];
    tabs?: any[];
    countdown?: { days?: number; hours?: number; minutes?: number; seconds?: number };
    sectionEnabled?: boolean;
    sectionBanner?: { image?: string; link?: string } | null;
    sectionMeta?: { title?: string; titleBn?: string; countdown?: any };
  } | null>(null);
  const [himalayaSection, setHimalayaSection] = useState<{
    items?: any[];
    sectionEnabled?: boolean;
    sectionBanner?: { image?: string; link?: string } | null;
    sectionMeta?: { title?: string; titleBn?: string };
  } | null>(null);

  useEffect(() => {
    let isMounted = true;
    apiRequest<any>('/retail/home/recommended?platform=mobile', { method: 'GET' })
      .then((res) => {
        if (isMounted && res?.success) {
          setRecommendedSection(res);
        }
      })
      .catch(() => {});
    apiRequest<any>('/retail/home/weekday-deals?platform=mobile', { method: 'GET' })
      .then((res) => {
        if (isMounted && res?.success) {
          setWeekdayDealsSection(res);
        }
      })
      .catch(() => {});
    apiRequest<any>('/retail/home/refresh-with-himalaya?platform=mobile', { method: 'GET' })
      .then((res) => {
        if (isMounted && res?.success) {
          setHimalayaSection(res);
        }
      })
      .catch(() => {});
    return () => {
      isMounted = false;
    };
  }, []);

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
      {/* 1. Ecommerce Hero Carousel (Dedicated /mobile/retail/hero-image API) */}
      <EcommerceHeroCarousel vertical="retail" bannerData={homeData?.banner} homeData={homeData} />

      {/* 2. Favourite Categories 2-Row Horizontal Carousel (Manual swipe, 2.5 cards visible) */}
      {isSectionVisible('categories') && (
        <>
          <SectionTopBanner banner={getSectionBanner('categories')} vertical="ecommerce" />
          <FavouriteCategoriesCarousel categories={homeData?.categories} />
        </>
      )}

      {/* 3. Recommended for you Section (Dedicated /retail/home/recommended?platform=mobile) */}
      {isSectionVisible('recommended') && recommendedSection?.sectionEnabled !== false && (
        <>
          <SectionTopBanner
            banner={
              recommendedSection?.sectionBanner?.image
                ? {
                    image: resolveImageUrl(recommendedSection.sectionBanner.image),
                    link: recommendedSection.sectionBanner.link || null,
                  }
                : getSectionBanner('recommended')
            }
            vertical="ecommerce"
            fallbackSubCategory="Deals"
          />
          <FlashDeal
            items={
              Array.isArray(recommendedSection?.items) && recommendedSection.items.length > 0
                ? recommendedSection.items
                : homeData?.flashDeals?.items
            }
            title={
              isBangla
                ? recommendedSection?.sectionMeta?.titleBn || 'আপনার জন্য বাছাইকৃত'
                : recommendedSection?.sectionMeta?.title || 'Recommended for you'
            }
            countdown={homeData?.flashDeals?.countdown}
          />
        </>
      )}

      {/* 4. Weekday Deals Section (Dedicated /retail/home/weekday-deals?platform=mobile) */}
      {isSectionVisible('weekday-deals') && weekdayDealsSection?.sectionEnabled !== false && (
        <>
          <SectionTopBanner
            banner={
              weekdayDealsSection?.sectionBanner?.image
                ? {
                    image: resolveImageUrl(weekdayDealsSection.sectionBanner.image),
                    link: weekdayDealsSection.sectionBanner.link || null,
                  }
                : getSectionBanner('weekday-deals')
            }
            vertical="ecommerce"
            fallbackSubCategory="Deals"
          />
          <WeekdayDeals
            title={
              isBangla
                ? weekdayDealsSection?.sectionMeta?.titleBn || 'উইকডে ডিলস!!!'
                : weekdayDealsSection?.sectionMeta?.title || 'Weekday Deals!!!'
            }
            initialCountdown={
              weekdayDealsSection?.countdown || weekdayDealsSection?.sectionMeta?.countdown
            }
            homeData={homeData}
            categories={
              weekdayDealsSection
                ? Array.isArray(weekdayDealsSection.tabs) && weekdayDealsSection.tabs.length > 0
                  ? weekdayDealsSection.tabs
                  : Array.from(
                      new Map(
                        (weekdayDealsSection.items || [])
                          .map((it: any) => it?.category)
                          .filter((c: any) => c && (c.id || c.slug || c.name))
                          .map((c: any) => [String(c.id || c.slug || c.name), c])
                      ).values()
                    )
                : homeData?.categories
            }
            items={
              Array.isArray(weekdayDealsSection?.items) && weekdayDealsSection.items.length > 0
                ? weekdayDealsSection.items
                : homeData?.gadgets || homeData?.flashDeals?.items
            }
          />
        </>
      )}

      {/* 5. First Single Promo Banner Section from API */}
      <PromoSingleBanner
        banner={homeData?.topBanner?.banner1 || (Array.isArray(homeData?.banners) ? homeData.banners[0] : undefined)}
        height={145}
        onPress={onExploreDealsPress}
      />

      {/* 6. Refresh with Himalaya Section (Dedicated /retail/home/refresh-with-himalaya?platform=mobile) */}
      {isSectionVisible('refresh-with-himalaya') && himalayaSection?.sectionEnabled !== false && (
        <>
          <SectionTopBanner
            banner={
              himalayaSection?.sectionBanner?.image
                ? {
                    image: resolveImageUrl(himalayaSection.sectionBanner.image),
                    link: himalayaSection.sectionBanner.link || null,
                  }
                : getSectionBanner('refresh-with-himalaya')
            }
            vertical="ecommerce"
            fallbackSubCategory="Beauty"
          />
          <ProductDealCarousel
            title={himalayaSection?.sectionMeta?.title || 'Refresh with Himalaya'}
            titleBn={himalayaSection?.sectionMeta?.titleBn || 'হিমালয়ার সাথে ফ্রেশ থাকুন'}
            items={
              Array.isArray(himalayaSection?.items) && himalayaSection.items.length > 0
                ? himalayaSection.items
                : homeData?.beauty
            }
            defaultProducts={HIMALAYA_PRODUCTS}
            seeAllSubCategory="Beauty"
          />
        </>
      )}

      {/* 7. Hot & Trending Right Now Section (Best Sellers) */}
      {isSectionVisible('best-sellers') && (
        <>
          <SectionTopBanner
            banner={getSectionBanner('best-sellers')}
            vertical="ecommerce"
            fallbackSubCategory="Deals"
          />
          <ProductDealCarousel
            title="Hot & Trending Right Now 🔥"
            titleBn="এই মুহূর্তে ট্রেন্ডিং 🔥"
            items={homeData?.bestSellers}
            defaultProducts={TRENDING_PRODUCTS}
            seeAllSubCategory="Deals"
          />
        </>
      )}

      {/* 8. Second Single Promo Banner Section from API */}
      <PromoSingleBanner
        banner={homeData?.topBanner?.banner2 || homeData?.bottomBanner || (Array.isArray(homeData?.banners) ? homeData.banners[1] : undefined)}
        localAsset={require('../../../assets/banners/best_deals_banner.png')}
        height={145}
        onPress={onExploreDealsPress}
      />

      {/* 9. Next Section 1: Tech & Smart Gadgets (Website API Category) */}
      {isSectionVisible('gadgets') && (
        <>
          <SectionTopBanner
            banner={getSectionBanner('gadgets')}
            vertical="ecommerce"
            fallbackSubCategory="Gadgets"
          />
          <ProductDealCarousel
            title={sections?.gadgetSection?.title || 'Tech & Smart Gadgets'}
            titleBn={sections?.gadgetSection?.titleBn || 'স্মার্ট ইলেকট্রনিক্স ও গ্যাজেটস'}
            items={homeData?.gadgets || ecommerceData.smartElectronics}
            showDiscountRibbon={false}
            badgePattern={['Top Seller', 'New', 'Most Picked']}
            seeAllSubCategory="Gadgets"
          />
        </>
      )}

      {/* 10. Next Section 2: Trendy Fashion & Apparel (Website API Category) */}
      {isSectionVisible('trendy-fashion') && (
        <>
          <SectionTopBanner
            banner={getSectionBanner('trendy-fashion')}
            vertical="ecommerce"
            fallbackSubCategory="Fashion"
          />
          <ProductDealCarousel
            title={sections?.trendyFashion?.title || 'Trendy Fashion & Apparel'}
            titleBn={sections?.trendyFashion?.titleBn || 'ট্রেন্ডি ফ্যাশন ও পোশাক'}
            items={homeData?.fashion || ecommerceData.trendyFashion}
            showDiscountRibbon={false}
            badgePattern={['Most Picked', 'Buy & Save', 'Most Picked']}
            seeAllSubCategory="Fashion"
          />
        </>
      )}

      {/* 11. Next Section 3: Watches, Shoes & Bags (Website API Category) */}
      {isSectionVisible('accessories') && (
        <>
          <SectionTopBanner
            banner={getSectionBanner('accessories')}
            vertical="ecommerce"
            fallbackSubCategory="Accessories"
          />
          <ProductDealCarousel
            title={sections?.accessoriesSection?.title || 'Watches, Shoes & Bags'}
            titleBn={sections?.accessoriesSection?.titleBn || 'ঘড়ি, জুতো ও ব্যাগ'}
            items={homeData?.accessories || ecommerceData.watchesAccessories}
            showDiscountRibbon={false}
            badgePattern={['Most Picked', 'B2G1', '']}
            seeAllSubCategory="Accessories"
          />
        </>
      )}

      {/* 12. Next Section 4: Trending This Week 🚀 (Website API Category with Discount Ribbons) */}
      <ProductDealCarousel
        title="Trending This Week 🚀"
        titleBn="এই সপ্তাহের ট্রেন্ডিং 🚀"
        items={homeData?.bestSellers || homeData?.flashDeals?.items || ecommerceData.bestSellers}
        showDiscountRibbon={true}
        badgePattern={['Most Picked']}
        seeAllSubCategory="Deals"
      />

      {/* 13. Today's Featured Finds Section (Dark Teal/Green Background Showcase) */}
      <ProductDealCarousel
        title="Today's Featured Finds"
        titleBn="আজকের বিশেষ কালেকশন"
        items={homeData?.todaysFeatured || (Array.isArray(homeData?.flashDeals?.items) ? homeData.flashDeals.items.slice(0, 8) : undefined)}
        defaultProducts={TODAYS_FEATURED_PRODUCTS}
        containerBgColor="#0D3B34"
        titleColor="#FFFFFF"
        showDiscountRibbon={true}
        seeAllSubCategory="Deals"
      />

      {/* 14. ✨ Spice Up Your Cooking Game Section */}
      <ProductDealCarousel
        title="✨ Spice Up Your Cooking Game"
        titleBn="✨ রান্নার সেরা মশলা কালেকশন"
        items={homeData?.spices || homeData?.dailyEssentials}
        defaultProducts={SPICE_COOKING_PRODUCTS}
        showDiscountRibbon={true}
        seeAllSubCategory="Cooking"
      />

      {/* 15. Body Spray & Perfume Section */}
      <ProductDealCarousel
        title="Body Spray & Perfume"
        titleBn="বডি স্প্রে ও পারফিউম"
        items={homeData?.fragrance || homeData?.beauty}
        defaultProducts={BODY_SPRAY_PRODUCTS}
        showDiscountRibbon={true}
        seeAllSubCategory="Beauty"
      />

      {/* 16. Happy Hour Section (Home Decoration) */}
      {isSectionVisible('home-decoration') && (
        <>
          <SectionTopBanner banner={getSectionBanner('home-decoration')} vertical="ecommerce" />
          <WeekdayDeals
            title={isBangla ? 'হ্যাপি আওয়ার!!!' : 'Happy Hour!!!'}
            hideDays={true}
            initialCountdown={{ days: 0, hours: 13, minutes: 10, seconds: 34 }}
            defaultCategoryId="home-decor"
            reverseCategories={true}
            showCardBadge={false}
            homeData={homeData}
            categories={homeData?.categories}
            items={homeData?.homeDecoration || homeData?.flashDeals?.items}
          />
        </>
      )}

      {/* 17. Highlighted Ecommerce Picks Strip (New Arrivals) */}
      {isSectionVisible('new-arrivals') && (
        <>
          <SectionTopBanner
            banner={getSectionBanner('new-arrivals')}
            vertical="ecommerce"
            fallbackSubCategory="NewArrivals"
          />
          <ProductDealCarousel
            hideHeader={true}
            containerGradientColors={
              isDarkMode
                ? ['#0F2933', '#133845', '#0B1F28']
                : ['#F4FCFF', '#DCF6FE', '#A6E5FA']
            }
            items={
              homeData?.newArrivals && homeData.newArrivals.length > 0
                ? homeData.newArrivals
                : homeData?.homeDecoration && homeData.homeDecoration.length > 0
                ? homeData.homeDecoration
                : ecommerceData.newArrivals
            }
            showDiscountRibbon={true}
            badgePattern={['Most Picked']}
            seeAllSubCategory="NewArrivals"
          />
        </>
      )}

      {/* 18. Bottom Showcase: Green Essentials Banner, 2-Column Category Cards, Brand Logos Strip & Trust Badges */}
      <EcommerceBottomShowcase
        homeData={homeData}
        onShopNowPress={onShopCollectionPress}
      />
    </View>
  );
};
