import React, { useMemo, useState, useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { rootNavigate } from '../../navigation/navigationRef';
import { useTheme } from '../../context/ThemeContext';
import { useCategory } from '../../context/CategoryContext';
import { useLanguage } from '../../context/LanguageContext';
import {
  useGetGroceryHomeQuery,
  useGetGroceryCategoriesQuery,
  useGetGroceryProductsQuery,
} from '../../api/rtk/groceryApi';
import { groceryService, GroceryHomeFeed } from '../../api/services/grocery.service';
import { groceryData } from '../../data/productsData';
import { GrocerySkeleton } from '../common/Skeleton';
import { apiRequest } from '../../api/client';
import { resolveImageUrl } from '../../api/config';
import { SectionTopBanner } from '../common/SectionTopBanner';
import { useVerticalSectionBanners } from '../../hooks/useVerticalSectionBanners';

// Shared layout components matching Ecommerce 100% visually
import { EcommerceHeroCarousel } from '../Ecommerce/EcommerceHeroCarousel';
import {
  FavouriteCategoriesCarousel,
  FavouriteCategoryItem,
} from '../Ecommerce/FavouriteCategoriesCarousel';
import { FlashDeal } from '../Ecommerce/FlashDeal';
import { WeekdayDeals } from '../Ecommerce/WeekdayDeals';
import { PromoSingleBanner } from '../Ecommerce/PromoSingleBanner';
import {
  ProductDealCarousel,
  DealCarouselProduct,
} from '../Ecommerce/ProductDealCarousel';
import { EcommerceBottomShowcase } from '../Ecommerce/EcommerceBottomShowcase';

const GROCERY_HERO_BANNERS = [
  'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1588964895597-cfccd6e2dbf9?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1550989460-0adf9ea622e2?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1506617420156-8e4536971650?auto=format&fit=crop&w=1200&q=80',
];

const GROCERY_FALLBACK_CATEGORIES: FavouriteCategoryItem[] = [
  {
    id: 'fresh-vegetables',
    name: 'Fresh Vegetables',
    nameBn: 'তাজা সবজি',
    imageUrl:
      'https://images.unsplash.com/photo-1566385101042-1a0aa0c12e8c?auto=format&fit=crop&w=300&q=80',
    slug: 'fresh-vegetables',
  },
  {
    id: 'fresh-fruits',
    name: 'Fresh Fruits',
    nameBn: 'তাজা ফলমূল',
    imageUrl:
      'https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=300&q=80',
    slug: 'fresh-fruits',
  },
  {
    id: 'fish-meat',
    name: 'Fish & Meat',
    nameBn: 'মাছ ও মাংস',
    imageUrl:
      'https://images.unsplash.com/photo-1607623814075-e51df1bdc82f?auto=format&fit=crop&w=300&q=80',
    slug: 'fish-meat',
  },
  {
    id: 'atta-rice-oil',
    name: 'Atta, Rice & Oil',
    nameBn: 'আটা, চাল ও তেল',
    imageUrl:
      'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=300&q=80',
    slug: 'atta-rice-oil',
  },
  {
    id: 'dairy-eggs',
    name: 'Dairy & Eggs',
    nameBn: 'দুধ ও ডিম',
    imageUrl:
      'https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=300&q=80',
    slug: 'dairy-eggs',
  },
  {
    id: 'snacks-noodles',
    name: 'Snacks & Noodles',
    nameBn: 'স্ন্যাকস ও নুডলস',
    imageUrl:
      'https://images.unsplash.com/photo-1612929633738-8fe44f7ec841?auto=format&fit=crop&w=300&q=80',
    slug: 'snacks-noodles',
  },
  {
    id: 'tea-coffee',
    name: 'Tea & Beverages',
    nameBn: 'চা, কফি ও পানীয়',
    imageUrl:
      'https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=300&q=80',
    slug: 'tea-coffee',
  },
  {
    id: 'household-cleaning',
    name: 'Cleaning & Care',
    nameBn: 'ক্লিনিং ও কেয়ার',
    imageUrl:
      'https://images.unsplash.com/photo-1583947215259-38e31be8751f?auto=format&fit=crop&w=300&q=80',
    slug: 'household-cleaning',
  },
];

const GROCERY_HIMALAYA_PRODUCTS: DealCarouselProduct[] = [
  {
    id: 'ghim-1',
    name: 'Himalaya Brightening Vitamin C Wash',
    discountAmount: '৳99',
    unit: 'Per Piece',
    originalPrice: '৳220',
    salePrice: '৳121',
    salePriceNumber: 121,
    image:
      'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=300&q=80',
    brand: 'Himalaya',
  },
  {
    id: 'ghim-2',
    name: 'Himalaya Purifying Neem Face Wash 150ml',
    discountAmount: '৳70',
    unit: 'Per Piece',
    originalPrice: '৳299',
    salePrice: '৳229',
    salePriceNumber: 229,
    image:
      'https://images.unsplash.com/photo-1556228722-d0b71e16447c?auto=format&fit=crop&w=300&q=80',
    brand: 'Himalaya',
  },
  {
    id: 'ghim-3',
    name: 'Himalaya Anti-Dandruff Shampoo Duo',
    badges: ['B1G1', 'New'],
    unit: 'Per Piece',
    salePrice: '৳270',
    salePriceNumber: 270,
    image:
      'https://images.unsplash.com/photo-1535585209827-a15fcdbc4c2d?auto=format&fit=crop&w=300&q=80',
    brand: 'Himalaya',
  },
  {
    id: 'ghim-4',
    name: 'Himalaya Natural Glow Kesar Cream',
    discountAmount: '৳45',
    unit: 'Per Piece',
    originalPrice: '৳195',
    salePrice: '৳150',
    salePriceNumber: 150,
    image:
      'https://images.unsplash.com/photo-1608248597359-009772c91836?auto=format&fit=crop&w=300&q=80',
    brand: 'Himalaya',
  },
];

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
  onExploreDealsPress,
  onCategoryPress,
  onBestDealsBannerPress,
}) => {
  const { isDarkMode } = useTheme();
  const { isBangla } = useLanguage();
  const { setActiveCategory, setActiveSubCategory } = useCategory();
  const { isSectionVisible, getSectionBanner } = useVerticalSectionBanners('grocery');
  const [v2Sections, setV2Sections] = useState<Record<string, any>>({});

  useEffect(() => {
    let isMounted = true;
    const slugs = [
      'categories',
      'recommended',
      'weekday-deals',
      'mid-promo-banner-1',
      'refresh-with-himalaya',
      'hot-trending',
      'mid-promo-banner-2',
      'unilever-week',
      'cleaning',
      'snacks-beverages',
      'trending-this-week',
      'todays-featured-finds',
      'spice-up-cooking-game',
      'fresh-produce',
      'happy-hour',
      'bottom-promo',
      'partner-brands',
      'trust-badges',
    ];

    Promise.allSettled(
      slugs.map((slug) =>
        apiRequest<any>(`/grocery/home/${slug}?platform=mobile`, { method: 'GET' }).then((res) => ({
          slug,
          res,
        }))
      )
    ).then((results) => {
      if (!isMounted) return;
      const next: Record<string, any> = {};
      results.forEach((r) => {
        if (r.status === 'fulfilled' && r.value?.res?.success) {
          next[r.value.slug] = r.value.res;
        }
      });
      if (Object.keys(next).length > 0) {
        setV2Sections(next);
      }
    });

    return () => {
      isMounted = false;
    };
  }, []);

  const isV2SectionVisible = (slug: string) =>
    isSectionVisible(slug) && v2Sections[slug]?.sectionEnabled !== false;

  const getV2SectionBanner = (slug: string) => {
    const sb = v2Sections[slug]?.sectionBanner;
    if (sb?.image) {
      return {
        image: resolveImageUrl(sb.image),
        link: sb.link || null,
      };
    }
    return getSectionBanner(slug);
  };

  const deriveTabsFromItems = (sec: any, fallbackCats: any) => {
    if (!sec) return fallbackCats;
    if (Array.isArray(sec.tabs) && sec.tabs.length > 0) return sec.tabs;
    return Array.from(
      new Map(
        (sec.items || [])
          .map((it: any) => it?.category)
          .filter((c: any) => c && (c.id || c.slug || c.name))
          .map((c: any) => [String(c.id || c.slug || c.name), c])
      ).values()
    );
  };

  // Live Backend API Queries
  const { data: rtkGroceryData, isLoading: isGroceryLoading } = useGetGroceryHomeQuery();
  const { data: groceryCategories } = useGetGroceryCategoriesQuery();
  const { data: groceryCatalog } = useGetGroceryProductsQuery({ limit: 60 });

  const [localGroceryData, setLocalGroceryData] = useState<GroceryHomeFeed | null>(null);

  // Fallback to direct HTTP groceryService if RTK Query is yet unpopulated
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

  const handleExploreOffers = () => {
    if (onExploreDealsPress) {
      onExploreDealsPress();
    } else {
      try {
        rootNavigate('OffersTab');
      } catch (e) {}
    }
  };

  const resolvedCategories = useMemo(() => {
    if (Array.isArray(groceryHomeData?.categories) && groceryHomeData.categories.length > 0) {
      return groceryHomeData.categories;
    }
    if (Array.isArray(groceryCategories) && groceryCategories.length > 0) {
      return groceryCategories;
    }
    return undefined;
  }, [groceryHomeData, groceryCategories]);

  // Live API collections with clean grocery catalog fallbacks
  const recommendedItems = useMemo(() => {
    if (Array.isArray(groceryHomeData?.freshDeals?.items) && groceryHomeData.freshDeals.items.length > 0) {
      return groceryHomeData.freshDeals.items;
    }
    if (Array.isArray(groceryHomeData?.freshPicks) && groceryHomeData.freshPicks.length > 0) {
      return groceryHomeData.freshPicks;
    }
    if (Array.isArray(groceryCatalog) && groceryCatalog.length > 0) {
      return groceryCatalog.slice(0, 8);
    }
    return undefined;
  }, [groceryHomeData, groceryCatalog]);

  const unileverItems = useMemo(() => {
    if (Array.isArray(groceryHomeData?.unileverWeek) && groceryHomeData.unileverWeek.length > 0) {
      return groceryHomeData.unileverWeek;
    }
    if (Array.isArray(groceryHomeData?.cleaning) && groceryHomeData.cleaning.length > 0) {
      return groceryHomeData.cleaning;
    }
    if (Array.isArray(groceryCatalog) && groceryCatalog.length > 8) {
      return groceryCatalog.slice(8, 16);
    }
    return undefined;
  }, [groceryHomeData, groceryCatalog]);

  const cleaningItems = useMemo(() => {
    if (Array.isArray(groceryHomeData?.cleaning) && groceryHomeData.cleaning.length > 0) {
      return groceryHomeData.cleaning;
    }
    if (Array.isArray(groceryHomeData?.dailyEssentials) && groceryHomeData.dailyEssentials.length > 0) {
      return groceryHomeData.dailyEssentials;
    }
    if (Array.isArray(groceryCatalog) && groceryCatalog.length > 16) {
      return groceryCatalog.slice(16, 24);
    }
    return undefined;
  }, [groceryHomeData, groceryCatalog]);

  const snacksItems = useMemo(() => {
    if (Array.isArray(groceryHomeData?.snacksNoodles) && groceryHomeData.snacksNoodles.length > 0) {
      return groceryHomeData.snacksNoodles;
    }
    if (Array.isArray(groceryHomeData?.snacksBeverages) && groceryHomeData.snacksBeverages.length > 0) {
      return groceryHomeData.snacksBeverages;
    }
    if (Array.isArray(groceryCatalog) && groceryCatalog.length > 24) {
      return groceryCatalog.slice(24, 32);
    }
    return undefined;
  }, [groceryHomeData, groceryCatalog]);

  const hotTrendingItems = useMemo(() => {
    if (Array.isArray(groceryHomeData?.hotTrending) && groceryHomeData.hotTrending.length > 0) {
      return groceryHomeData.hotTrending;
    }
    if (Array.isArray(groceryHomeData?.staples) && groceryHomeData.staples.length > 0) {
      return groceryHomeData.staples;
    }
    if (Array.isArray(groceryCatalog) && groceryCatalog.length > 32) {
      return groceryCatalog.slice(32, 40);
    }
    return undefined;
  }, [groceryHomeData, groceryCatalog]);

  const todaysFeaturedItems = useMemo(() => {
    if (Array.isArray(groceryHomeData?.todayFeatured) && groceryHomeData.todayFeatured.length > 0) {
      return groceryHomeData.todayFeatured;
    }
    if (Array.isArray(groceryHomeData?.dairyBakery) && groceryHomeData.dairyBakery.length > 0) {
      return groceryHomeData.dairyBakery;
    }
    if (Array.isArray(groceryCatalog) && groceryCatalog.length > 40) {
      return groceryCatalog.slice(40, 48);
    }
    return undefined;
  }, [groceryHomeData, groceryCatalog]);

  const freshProduceItems = useMemo(() => {
    if (Array.isArray(groceryHomeData?.freshProduce) && groceryHomeData.freshProduce.length > 0) {
      return groceryHomeData.freshProduce;
    }
    if (Array.isArray(groceryHomeData?.freshPicks) && groceryHomeData.freshPicks.length > 0) {
      return groceryHomeData.freshPicks;
    }
    return recommendedItems;
  }, [groceryHomeData, recommendedItems]);

  const cookingItems = useMemo(() => {
    if (Array.isArray(groceryHomeData?.staples) && groceryHomeData.staples.length > 0) {
      return groceryHomeData.staples;
    }
    if (Array.isArray(groceryHomeData?.dailyEssentials) && groceryHomeData.dailyEssentials.length > 0) {
      return groceryHomeData.dailyEssentials;
    }
    return hotTrendingItems;
  }, [groceryHomeData, hotTrendingItems]);

  if (isGroceryLoading && !groceryHomeData) {
    return <GrocerySkeleton />;
  }

  return (
    <View style={styles.container}>
      {/* 1. Grocery Hero Carousel */}
      <EcommerceHeroCarousel
        vertical="grocery"
        bannerData={groceryHomeData?.banner || groceryHomeData?.settings?.heroBanner}
        homeData={groceryHomeData}
        fallbackBanners={GROCERY_HERO_BANNERS}
        onBannerPress={handleExploreOffers}
      />

      {/* 2. Favourite Categories 2-Row Unified Carousel (All Grocery Categories) */}
      {isV2SectionVisible('categories') && (
        <>
          <SectionTopBanner banner={getV2SectionBanner('categories')} vertical="grocery" />
          <FavouriteCategoriesCarousel
            title={
              isBangla
                ? v2Sections['categories']?.sectionMeta?.titleBn || 'ফ্যাভরিট ক্যাটাগরি'
                : v2Sections['categories']?.sectionMeta?.title || 'FAVOURITE CATEGORIES'
            }
            categories={
              resolvedCategories && resolvedCategories.length > 0
                ? resolvedCategories
                : v2Sections['categories']?.categories
            }
            fallbackCategories={GROCERY_FALLBACK_CATEGORIES}
            targetVertical="grocery"
            onCategoryPress={(cat) => {
              if (onCategoryPress) onCategoryPress(cat.id);
              handleCategoryClick(cat.name);
            }}
          />
        </>
      )}

      {/* 3. Recommended for you Section */}
      {isV2SectionVisible('recommended') && (
        <>
          <SectionTopBanner banner={getV2SectionBanner('recommended')} vertical="grocery" />
          <FlashDeal
            items={
              Array.isArray(v2Sections['recommended']?.items) &&
              v2Sections['recommended'].items.length > 0
                ? v2Sections['recommended'].items
                : recommendedItems
            }
            fallbackItems={groceryData?.freshPicks}
            targetVertical="grocery"
            title={
              isBangla
                ? v2Sections['recommended']?.sectionMeta?.titleBn || 'আপনার জন্য প্রস্তাবিত'
                : v2Sections['recommended']?.sectionMeta?.title || 'Recommended for you'
            }
            countdown={groceryHomeData?.freshDeals?.countdown}
          />
        </>
      )}

      {/* 4. Weekday Deals Section */}
      {isV2SectionVisible('weekday-deals') && (
        <>
          <SectionTopBanner banner={getV2SectionBanner('weekday-deals')} vertical="grocery" />
          <WeekdayDeals
            title={
              isBangla
                ? v2Sections['weekday-deals']?.sectionMeta?.titleBn || 'উইকডে ডিলস!!!'
                : v2Sections['weekday-deals']?.sectionMeta?.title || 'Weekday Deals!!!'
            }
            initialCountdown={
              v2Sections['weekday-deals']?.countdown || v2Sections['weekday-deals']?.sectionMeta?.countdown
            }
            targetVertical="grocery"
            homeData={groceryHomeData}
            categories={deriveTabsFromItems(v2Sections['weekday-deals'], resolvedCategories)}
            fallbackCategories={GROCERY_FALLBACK_CATEGORIES}
            fallbackCatalog={groceryCatalog}
            items={
              Array.isArray(v2Sections['weekday-deals']?.items) &&
              v2Sections['weekday-deals'].items.length > 0
                ? v2Sections['weekday-deals'].items
                : freshProduceItems
            }
          />
        </>
      )}

      {/* 5. First Single Promo Banner Section (mid-promo-banner-1) */}
      {isV2SectionVisible('mid-promo-banner-1') && (
        <PromoSingleBanner
          banner={
            v2Sections['mid-promo-banner-1']?.midPromoBanner1 ||
            v2Sections['mid-promo-banner-1']?.banner ||
            v2Sections['mid-promo-banner-1']?.sectionBanner ||
            groceryHomeData?.promoBanners?.[0] ||
            groceryHomeData?.showcaseBanners?.himalayaBanner
          }
          onPress={onBestDealsBannerPress || (() => handleCategoryClick())}
        />
      )}

      {/* 6. Refresh with Himalaya Section */}
      {isV2SectionVisible('refresh-with-himalaya') && (
        <>
          <SectionTopBanner banner={getV2SectionBanner('refresh-with-himalaya')} vertical="grocery" />
          <ProductDealCarousel
            title={v2Sections['refresh-with-himalaya']?.sectionMeta?.title || 'Refresh with Himalaya'}
            titleBn={v2Sections['refresh-with-himalaya']?.sectionMeta?.titleBn || 'হিমালয়ার সাথে ফ্রেশ থাকুন'}
            items={
              Array.isArray(v2Sections['refresh-with-himalaya']?.items) &&
              v2Sections['refresh-with-himalaya'].items.length > 0
                ? v2Sections['refresh-with-himalaya'].items
                : unileverItems
            }
            defaultProducts={GROCERY_HIMALAYA_PRODUCTS}
            targetVertical="grocery"
            seeAllSubCategory="Personal Care"
          />
        </>
      )}

      {/* 7. Hot & Trending Right Now Section */}
      {isV2SectionVisible('hot-trending') && (
        <>
          <SectionTopBanner banner={getV2SectionBanner('hot-trending')} vertical="grocery" />
          <ProductDealCarousel
            title={v2Sections['hot-trending']?.sectionMeta?.title || 'Hot & Trending Right Now 🔥'}
            titleBn={v2Sections['hot-trending']?.sectionMeta?.titleBn || 'এই মুহূর্তে ট্রেন্ডিং 🔥'}
            items={
              Array.isArray(v2Sections['hot-trending']?.items) &&
              v2Sections['hot-trending'].items.length > 0
                ? v2Sections['hot-trending'].items
                : hotTrendingItems
            }
            defaultProducts={groceryData?.hotTrending}
            targetVertical="grocery"
            seeAllSubCategory="Trending"
          />
        </>
      )}

      {/* 8. Second Single Promo Banner Section (mid-promo-banner-2) */}
      {isV2SectionVisible('mid-promo-banner-2') && (
        <PromoSingleBanner
          banner={
            v2Sections['mid-promo-banner-2']?.midPromoBanner2 ||
            v2Sections['mid-promo-banner-2']?.banner ||
            v2Sections['mid-promo-banner-2']?.sectionBanner ||
            groceryHomeData?.bestDealsBanner ||
            groceryHomeData?.promoBanners?.[1]
          }
          localAsset={require('../../../assets/banners/best_deals_banner.png')}
          height={145}
          onPress={onBestDealsBannerPress || handleExploreOffers}
        />
      )}

      {/* 9. Unilever Week Section */}
      {isV2SectionVisible('unilever-week') && (
        <>
          <SectionTopBanner banner={getV2SectionBanner('unilever-week')} vertical="grocery" />
          <ProductDealCarousel
            title={v2Sections['unilever-week']?.sectionMeta?.title || 'Unilever Week'}
            titleBn={v2Sections['unilever-week']?.sectionMeta?.titleBn || 'ইউনিলিভার সপ্তাহ'}
            items={
              Array.isArray(v2Sections['unilever-week']?.items) &&
              v2Sections['unilever-week'].items.length > 0
                ? v2Sections['unilever-week'].items
                : unileverItems
            }
            defaultProducts={groceryData?.unileverWeek}
            showDiscountRibbon={false}
            badgePattern={['Top Seller', 'New', 'Most Picked']}
            targetVertical="grocery"
            seeAllSubCategory="Personal Care"
          />
        </>
      )}

      {/* 10. Everyday Cleaning Essentials Section */}
      {isV2SectionVisible('cleaning') && (
        <>
          <SectionTopBanner banner={getV2SectionBanner('cleaning')} vertical="grocery" />
          <ProductDealCarousel
            title={v2Sections['cleaning']?.sectionMeta?.title || 'Everyday Cleaning Essentials'}
            titleBn={v2Sections['cleaning']?.sectionMeta?.titleBn || 'দৈনন্দিন পরিষ্কারের সামগ্রী'}
            items={
              Array.isArray(v2Sections['cleaning']?.items) &&
              v2Sections['cleaning'].items.length > 0
                ? v2Sections['cleaning'].items
                : cleaningItems
            }
            defaultProducts={groceryData?.dailyEssentials}
            showDiscountRibbon={false}
            badgePattern={['Most Picked', 'Buy & Save', 'Most Picked']}
            targetVertical="grocery"
            seeAllSubCategory="Household & Cleaning"
          />
        </>
      )}

      {/* 11. Snacks, Noodles & More Section */}
      {isV2SectionVisible('snacks-beverages') && (
        <>
          <SectionTopBanner banner={getV2SectionBanner('snacks-beverages')} vertical="grocery" />
          <ProductDealCarousel
            title={v2Sections['snacks-beverages']?.sectionMeta?.title || 'Snacks, Noodles & More'}
            titleBn={v2Sections['snacks-beverages']?.sectionMeta?.titleBn || 'স্ন্যাকস, নুডলস ও আরও অনেক কিছু'}
            items={
              Array.isArray(v2Sections['snacks-beverages']?.items) &&
              v2Sections['snacks-beverages'].items.length > 0
                ? v2Sections['snacks-beverages'].items
                : snacksItems
            }
            defaultProducts={groceryData?.snacksNoodles}
            showDiscountRibbon={false}
            badgePattern={['Most Picked', 'B2G1', '']}
            targetVertical="grocery"
            seeAllSubCategory="Snacks & Biscuits"
          />
        </>
      )}

      {/* 12. Trending This Week Section */}
      {isV2SectionVisible('trending-this-week') && (
        <>
          <SectionTopBanner banner={getV2SectionBanner('trending-this-week')} vertical="grocery" />
          <ProductDealCarousel
            title={v2Sections['trending-this-week']?.sectionMeta?.title || 'Trending This Week 🚀'}
            titleBn={v2Sections['trending-this-week']?.sectionMeta?.titleBn || 'এই সপ্তাহের ট্রেন্ডিং 🚀'}
            items={
              Array.isArray(v2Sections['trending-this-week']?.items) &&
              v2Sections['trending-this-week'].items.length > 0
                ? v2Sections['trending-this-week'].items
                : hotTrendingItems
            }
            defaultProducts={groceryData?.hotTrending}
            showDiscountRibbon={true}
            badgePattern={['Most Picked']}
            targetVertical="grocery"
            seeAllSubCategory="Fresh Vegetables"
          />
        </>
      )}

      {/* 13. Today's Featured Finds Section */}
      {isV2SectionVisible('todays-featured-finds') && (
        <>
          <SectionTopBanner banner={getV2SectionBanner('todays-featured-finds')} vertical="grocery" />
          <ProductDealCarousel
            title={v2Sections['todays-featured-finds']?.sectionMeta?.title || "Today's Featured Finds"}
            titleBn={v2Sections['todays-featured-finds']?.sectionMeta?.titleBn || 'আজকের বিশেষ কালেকশন'}
            items={
              Array.isArray(v2Sections['todays-featured-finds']?.items) &&
              v2Sections['todays-featured-finds'].items.length > 0
                ? v2Sections['todays-featured-finds'].items
                : todaysFeaturedItems
            }
            defaultProducts={groceryData?.todaysFeatured}
            containerBgColor="#0D3B34"
            titleColor="#FFFFFF"
            showDiscountRibbon={true}
            targetVertical="grocery"
            seeAllSubCategory="Dairy & Eggs"
          />
        </>
      )}

      {/* 14. Spice Up Your Cooking Game Section */}
      {isV2SectionVisible('spice-up-cooking-game') && (
        <>
          <SectionTopBanner banner={getV2SectionBanner('spice-up-cooking-game')} vertical="grocery" />
          <ProductDealCarousel
            title={v2Sections['spice-up-cooking-game']?.sectionMeta?.title || '✨ Spice Up Your Cooking Game'}
            titleBn={v2Sections['spice-up-cooking-game']?.sectionMeta?.titleBn || '✨ রান্নার সেরা মশলা কালেকশন'}
            items={
              Array.isArray(v2Sections['spice-up-cooking-game']?.items) &&
              v2Sections['spice-up-cooking-game'].items.length > 0
                ? v2Sections['spice-up-cooking-game'].items
                : cookingItems
            }
            defaultProducts={groceryData?.dailyEssentials}
            showDiscountRibbon={true}
            targetVertical="grocery"
            seeAllSubCategory="Atta, Maida & Suji"
          />
        </>
      )}

      {/* 15. Fresh Produce & Fruits Section */}
      {isV2SectionVisible('fresh-produce') && (
        <>
          <SectionTopBanner banner={getV2SectionBanner('fresh-produce')} vertical="grocery" />
          <ProductDealCarousel
            title={v2Sections['fresh-produce']?.sectionMeta?.title || 'Fresh Produce & Fruits'}
            titleBn={v2Sections['fresh-produce']?.sectionMeta?.titleBn || 'তাজা সবজি ও ফলমূল'}
            items={
              Array.isArray(v2Sections['fresh-produce']?.items) &&
              v2Sections['fresh-produce'].items.length > 0
                ? v2Sections['fresh-produce'].items
                : freshProduceItems
            }
            defaultProducts={groceryData?.freshPicks}
            showDiscountRibbon={true}
            targetVertical="grocery"
            seeAllSubCategory="Fresh Vegetables"
          />
        </>
      )}

      {/* 16. Happy Hour Section */}
      {isV2SectionVisible('happy-hour') && (
        <>
          <SectionTopBanner banner={getV2SectionBanner('happy-hour')} vertical="grocery" />
          <WeekdayDeals
            title={
              isBangla
                ? v2Sections['happy-hour']?.sectionMeta?.titleBn || 'হ্যাপি আওয়ার!!!'
                : v2Sections['happy-hour']?.sectionMeta?.title || 'Happy Hour!!!'
            }
            hideDays={true}
            initialCountdown={
              v2Sections['happy-hour']?.countdown ||
              v2Sections['happy-hour']?.sectionMeta?.countdown || {
                days: 0,
                hours: 13,
                minutes: 10,
                seconds: 34,
              }
            }
            reverseCategories={true}
            showCardBadge={false}
            targetVertical="grocery"
            homeData={groceryHomeData}
            categories={deriveTabsFromItems(v2Sections['happy-hour'], resolvedCategories)}
            fallbackCategories={GROCERY_FALLBACK_CATEGORIES}
            fallbackCatalog={groceryCatalog}
            items={
              Array.isArray(v2Sections['happy-hour']?.items) &&
              v2Sections['happy-hour'].items.length > 0
                ? v2Sections['happy-hour'].items
                : groceryHomeData?.happyHourDeals || freshProduceItems
            }
          />
        </>
      )}

      {/* 17. Highlighted Grocery Picks Strip (Soft Cyan-Blue Gradient Band) */}
      <ProductDealCarousel
        hideHeader={true}
        containerGradientColors={
          isDarkMode
            ? ['#0F2933', '#133845', '#0B1F28']
            : ['#F4FCFF', '#DCF6FE', '#A6E5FA']
        }
        items={cookingItems}
        defaultProducts={groceryData?.dailyEssentials}
        showDiscountRibbon={true}
        badgePattern={['Most Picked']}
        targetVertical="grocery"
        seeAllSubCategory="Atta, Maida & Suji"
      />

      {/* 18. Bottom Showcase: bottom-promo, partner-brands & trust-badges */}
      <EcommerceBottomShowcase
        homeData={groceryHomeData}
        targetVertical="grocery"
        onShopNowPress={() => handleCategoryClick()}
        bottomPromoData={v2Sections['bottom-promo']?.bottomPromo}
        partnerBrandsData={v2Sections['partner-brands']?.partnerBrands}
        trustBadgesData={v2Sections['trust-badges']?.trustBadges}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
  },
});
