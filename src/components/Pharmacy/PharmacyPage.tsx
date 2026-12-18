import React, { useState, useEffect, useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import { useCategory } from '../../context/CategoryContext';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { rootNavigate } from '../../navigation/navigationRef';
import { pharmacyService, PharmacyPageFeed } from '../../api/services/pharmacy.service';
import { useGetPharmacyPageFeedQuery } from '../../api/rtk/pharmacyApi';
import { pharmacyData } from '../../data/productsData';
import { PharmacySkeleton } from '../common/Skeleton';
import { apiRequest } from '../../api/client';
import { resolveImageUrl } from '../../api/config';
import { SectionTopBanner } from '../common/SectionTopBanner';
import { useVerticalSectionBanners } from '../../hooks/useVerticalSectionBanners';

// Preserved Prescription Upload banner & modal
import { PharmacyPrescriptionBanner } from './PharmacyPrescriptionBanner';
import { PrescriptionUploadModal } from './PrescriptionUploadModal';

// Shared layout components matching Ecommerce & Grocery 100% visually
import { EcommerceHeroCarousel } from '../Ecommerce/EcommerceHeroCarousel';
import {
  FavouriteCategoriesCarousel,
  FavouriteCategoryItem,
} from '../Ecommerce/FavouriteCategoriesCarousel';
import { FlashDeal } from '../Ecommerce/FlashDeal';
import { WeekdayDeals } from '../Ecommerce/WeekdayDeals';
import { PromoSingleBanner } from '../Ecommerce/PromoSingleBanner';
import { ProductDealCarousel } from '../Ecommerce/ProductDealCarousel';
import { EcommerceBottomShowcase } from '../Ecommerce/EcommerceBottomShowcase';

const PHARMACY_HERO_BANNERS = [
  'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1576602976047-174e57a47881?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1583947215259-38e31be8751f?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1631549916768-4119b2e5f926?auto=format&fit=crop&w=1200&q=80',
];

const PHARMACY_FALLBACK_CATEGORIES: FavouriteCategoryItem[] = [
  {
    id: 'medicines',
    name: 'Everyday Medicines',
    nameBn: 'প্রয়োজনীয় ওষুধ',
    imageUrl:
      'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=300&q=80',
    slug: 'everyday-medicines',
  },
  {
    id: 'mother-baby',
    name: 'Mother & Baby',
    nameBn: 'মা ও শিশু যত্ন',
    imageUrl:
      'https://images.unsplash.com/photo-1515488042361-ee00e0ddd4e4?auto=format&fit=crop&w=300&q=80',
    slug: 'mother-baby',
  },
  {
    id: 'medical-devices',
    name: 'Medical Devices',
    nameBn: 'মেডিকেল ডিভাইস',
    imageUrl:
      'https://images.unsplash.com/photo-1583947215259-38e31be8751f?auto=format&fit=crop&w=300&q=80',
    slug: 'medical-devices',
  },
  {
    id: 'vitamins-nutrition',
    name: 'Vitamins & Nutrition',
    nameBn: 'ভিটামিন ও পুষ্টি',
    imageUrl:
      'https://images.unsplash.com/photo-1550572017-edd951b55104?auto=format&fit=crop&w=300&q=80',
    slug: 'vitamins-nutrition',
  },
  {
    id: 'diabetic-care',
    name: 'Diabetic Care',
    nameBn: 'ডায়াবেটিক কেয়ার',
    imageUrl:
      'https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&w=300&q=80',
    slug: 'diabetic-care',
  },
  {
    id: 'first-aid',
    name: 'First Aid & Hygiene',
    nameBn: 'ফার্স্ট এইড ও হাইজিন',
    imageUrl:
      'https://images.unsplash.com/photo-1603398938378-e54eab446dde?auto=format&fit=crop&w=300&q=80',
    slug: 'first-aid',
  },
  {
    id: 'pain-fever',
    name: 'Pain & Fever',
    nameBn: 'জ্বর ও ব্যথানাশক',
    imageUrl:
      'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?auto=format&fit=crop&w=300&q=80',
    slug: 'pain-fever',
  },
  {
    id: 'skin-care',
    name: 'Medicated Skin Care',
    nameBn: 'মেডিকেটেড স্কিন কেয়ার',
    imageUrl:
      'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=300&q=80',
    slug: 'skin-care',
  },
];

interface PharmacyPageProps {
  onShopMedicinesPress?: () => void;
  onUploadPrescriptionPress?: () => void;
  onCategoryPress?: (categoryId: string) => void;
  onViewAllCategoriesPress?: () => void;
  onServicePress?: (serviceId: string) => void;
}

export const PharmacyPage: React.FC<PharmacyPageProps> = ({
  onUploadPrescriptionPress,
  onCategoryPress,
}) => {
  const { setActiveCategory, setActiveSubCategory } = useCategory();
  const { isDarkMode } = useTheme();
  const { isBangla } = useLanguage();
  const { isSectionVisible, getSectionBanner } = useVerticalSectionBanners('pharmacy');

  const { data: rtkPharmacyFeed } = useGetPharmacyPageFeedQuery();
  const [localPharmacyFeed, setLocalPharmacyFeed] = useState<PharmacyPageFeed | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isPrescriptionModalOpen, setIsPrescriptionModalOpen] = useState<boolean>(false);
  const [v2Sections, setV2Sections] = useState<Record<string, any>>({});

  useEffect(() => {
    let isMounted = true;
    const slugs = [
      'categories',
      'prescription-banner',
      'recommended',
      'weekday-deals',
      'mid-promo-banner-1',
      'refresh-with-himalaya',
      'hot-trending',
      'mid-promo-banner-2',
      'everyday-medicines',
      'mother-baby',
      'medical-devices',
      'trending-this-week',
      'todays-featured-finds',
      'vitamins-supplements',
      'hygiene-personal-care',
      'happy-hour',
      'bottom-promo',
      'partner-brands',
      'trust-badges',
    ];

    Promise.allSettled(
      slugs.map((slug) =>
        apiRequest<any>(`/pharmacy/home/${slug}?platform=mobile`, { method: 'GET' }).then((res) => ({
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

  const pharmacyFeed = rtkPharmacyFeed || localPharmacyFeed;

  // Fallback if RTK query has not yet populated
  useEffect(() => {
    if (!rtkPharmacyFeed) {
      let isMounted = true;
      setIsLoading(true);

      pharmacyService
        .getPharmacyPageFeed()
        .then((feed) => {
          if (isMounted && feed) {
            setLocalPharmacyFeed(feed);
          }
        })
        .catch((err) => {
          console.warn('[PharmacyPage] Fallback feed error:', err);
        })
        .finally(() => {
          if (isMounted) setIsLoading(false);
        });

      return () => {
        isMounted = false;
      };
    } else {
      setIsLoading(false);
    }
  }, [rtkPharmacyFeed]);

  const handlePharmacyCategoryClick = (catId?: string) => {
    setActiveCategory('pharmacy');
    setActiveSubCategory(catId || null);
    try {
      rootNavigate('CategoriesTab');
    } catch (e) {}
  };

  const handleOpenPrescriptionModal = () => {
    if (onUploadPrescriptionPress) {
      onUploadPrescriptionPress();
    }
    setIsPrescriptionModalOpen(true);
  };

  const handleExploreOffers = () => {
    try {
      rootNavigate('OffersTab');
    } catch (e) {}
  };

  const fallbackSections = pharmacyData?.sections || [];

  const resolvedCategories = useMemo(() => {
    if (Array.isArray(pharmacyFeed?.categories) && pharmacyFeed.categories.length > 0) {
      return pharmacyFeed.categories;
    }
    return undefined;
  }, [pharmacyFeed]);

  const everydayItems = useMemo(() => {
    if (Array.isArray(pharmacyFeed?.everydayMedicines) && pharmacyFeed.everydayMedicines.length > 0) {
      return pharmacyFeed.everydayMedicines;
    }
    if (Array.isArray(pharmacyFeed?.products) && pharmacyFeed.products.length > 0) {
      return pharmacyFeed.products.slice(0, 8);
    }
    return fallbackSections[0]?.products;
  }, [pharmacyFeed, fallbackSections]);

  const motherBabyItems = useMemo(() => {
    if (Array.isArray(pharmacyFeed?.motherBaby) && pharmacyFeed.motherBaby.length > 0) {
      return pharmacyFeed.motherBaby;
    }
    return fallbackSections[1]?.products;
  }, [pharmacyFeed, fallbackSections]);

  const medicalDevicesItems = useMemo(() => {
    if (Array.isArray(pharmacyFeed?.medicalDevices) && pharmacyFeed.medicalDevices.length > 0) {
      return pharmacyFeed.medicalDevices;
    }
    return fallbackSections[2]?.products;
  }, [pharmacyFeed, fallbackSections]);

  const healthNutritionItems = useMemo(() => {
    if (Array.isArray(pharmacyFeed?.healthNutrition) && pharmacyFeed.healthNutrition.length > 0) {
      return pharmacyFeed.healthNutrition;
    }
    return fallbackSections[3]?.products;
  }, [pharmacyFeed, fallbackSections]);

  const trendingItems = useMemo(() => {
    if (Array.isArray(pharmacyFeed?.products) && pharmacyFeed.products.length > 0) {
      return pharmacyFeed.products;
    }
    return everydayItems;
  }, [pharmacyFeed, everydayItems]);

  const presBanner = pharmacyFeed?.prescriptionBanner;

  if (isLoading && !pharmacyFeed) {
    return <PharmacySkeleton />;
  }

  return (
    <View style={styles.container}>
      {/* 1. Pharmacy Hero Carousel */}
      <EcommerceHeroCarousel
        vertical="pharmacy"
        bannerData={pharmacyFeed?.hero || (pharmacyFeed as any)?.banner}
        homeData={pharmacyFeed}
        fallbackBanners={PHARMACY_HERO_BANNERS}
        onBannerPress={handleExploreOffers}
      />

      {/* 2. Favourite Categories 2-Row Unified Carousel (All Pharmacy Categories) */}
      {isV2SectionVisible('categories') && (
        <>
          <SectionTopBanner banner={getV2SectionBanner('categories')} vertical="pharmacy" />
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
            fallbackCategories={PHARMACY_FALLBACK_CATEGORIES}
            targetVertical="pharmacy"
            onCategoryPress={(cat) => {
              if (onCategoryPress) onCategoryPress(cat.id);
              handlePharmacyCategoryClick(cat.name);
            }}
          />
        </>
      )}

      {/* 3. Preserved Upload Prescription Promotional Banner */}
      {isV2SectionVisible('prescription-banner') && (
        <>
          <SectionTopBanner banner={getV2SectionBanner('prescription-banner')} vertical="pharmacy" />
          <PharmacyPrescriptionBanner
            presBanner={v2Sections['prescription-banner']?.prescriptionBanner || v2Sections['prescription-banner']?.banner || presBanner}
            onUploadPress={handleOpenPrescriptionModal}
          />
        </>
      )}

      {/* 4. Recommended for you Section */}
      {isV2SectionVisible('recommended') && (
        <>
          <SectionTopBanner banner={getV2SectionBanner('recommended')} vertical="pharmacy" />
          <FlashDeal
            items={
              Array.isArray(v2Sections['recommended']?.items) && v2Sections['recommended'].items.length > 0
                ? v2Sections['recommended'].items
                : everydayItems
            }
            fallbackItems={fallbackSections[0]?.products}
            targetVertical="pharmacy"
            title={
              isBangla
                ? v2Sections['recommended']?.sectionMeta?.titleBn || 'আপনার জন্য প্রস্তাবিত'
                : v2Sections['recommended']?.sectionMeta?.title || 'Recommended for you'
            }
          />
        </>
      )}

      {/* 5. Weekday Deals Section */}
      {isV2SectionVisible('weekday-deals') && (
        <>
          <SectionTopBanner banner={getV2SectionBanner('weekday-deals')} vertical="pharmacy" />
          <WeekdayDeals
            title={
              isBangla
                ? v2Sections['weekday-deals']?.sectionMeta?.titleBn || 'উইকডে ডিলস!!!'
                : v2Sections['weekday-deals']?.sectionMeta?.title || 'Weekday Deals!!!'
            }
            initialCountdown={
              v2Sections['weekday-deals']?.countdown || v2Sections['weekday-deals']?.sectionMeta?.countdown
            }
            targetVertical="pharmacy"
            homeData={pharmacyFeed}
            categories={deriveTabsFromItems(v2Sections['weekday-deals'], resolvedCategories)}
            fallbackCategories={PHARMACY_FALLBACK_CATEGORIES}
            fallbackCatalog={pharmacyFeed?.products}
            items={
              Array.isArray(v2Sections['weekday-deals']?.items) && v2Sections['weekday-deals'].items.length > 0
                ? v2Sections['weekday-deals'].items
                : everydayItems
            }
          />
        </>
      )}

      {/* 6. First Single Promo Banner Section (mid-promo-banner-1) */}
      {isV2SectionVisible('mid-promo-banner-1') && (
        <PromoSingleBanner
          banner={
            v2Sections['mid-promo-banner-1']?.midPromoBanner1 ||
            v2Sections['mid-promo-banner-1']?.banner ||
            v2Sections['mid-promo-banner-1']?.sectionBanner ||
            pharmacyFeed?.promoWidgets?.banner1
          }
          onPress={() => handlePharmacyCategoryClick()}
        />
      )}

      {/* 7. Refresh with Himalaya Section */}
      {isV2SectionVisible('refresh-with-himalaya') && (
        <>
          <SectionTopBanner banner={getV2SectionBanner('refresh-with-himalaya')} vertical="pharmacy" />
          <ProductDealCarousel
            title={v2Sections['refresh-with-himalaya']?.sectionMeta?.title || 'Refresh with Himalaya'}
            titleBn={v2Sections['refresh-with-himalaya']?.sectionMeta?.titleBn || 'হিমালয়ার সাথে ফ্রেশ থাকুন'}
            items={
              Array.isArray(v2Sections['refresh-with-himalaya']?.items) &&
              v2Sections['refresh-with-himalaya'].items.length > 0
                ? v2Sections['refresh-with-himalaya'].items
                : healthNutritionItems
            }
            defaultProducts={fallbackSections[3]?.products}
            targetVertical="pharmacy"
            seeAllSubCategory="Vitamins & Nutrition"
          />
        </>
      )}

      {/* 8. Hot & Trending Right Now Section */}
      {isV2SectionVisible('hot-trending') && (
        <>
          <SectionTopBanner banner={getV2SectionBanner('hot-trending')} vertical="pharmacy" />
          <ProductDealCarousel
            title={v2Sections['hot-trending']?.sectionMeta?.title || 'Hot & Trending Right Now 🔥'}
            titleBn={v2Sections['hot-trending']?.sectionMeta?.titleBn || 'এই মুহূর্তে ট্রেন্ডিং 🔥'}
            items={
              Array.isArray(v2Sections['hot-trending']?.items) &&
              v2Sections['hot-trending'].items.length > 0
                ? v2Sections['hot-trending'].items
                : trendingItems
            }
            defaultProducts={fallbackSections[0]?.products}
            targetVertical="pharmacy"
            seeAllSubCategory="Everyday Medicines"
          />
        </>
      )}

      {/* 9. Second Single Promo Banner Section (mid-promo-banner-2) */}
      {isV2SectionVisible('mid-promo-banner-2') && (
        <PromoSingleBanner
          banner={
            v2Sections['mid-promo-banner-2']?.midPromoBanner2 ||
            v2Sections['mid-promo-banner-2']?.banner ||
            v2Sections['mid-promo-banner-2']?.sectionBanner ||
            pharmacyFeed?.promoWidgets?.banner2
          }
          localAsset={require('../../../assets/banners/best_deals_banner.png')}
          height={145}
          onPress={handleExploreOffers}
        />
      )}

      {/* 10. Everyday Medicines Section */}
      {isV2SectionVisible('everyday-medicines') && (
        <>
          <SectionTopBanner banner={getV2SectionBanner('everyday-medicines')} vertical="pharmacy" />
          <ProductDealCarousel
            title={v2Sections['everyday-medicines']?.sectionMeta?.title || 'Everyday Medicines'}
            titleBn={v2Sections['everyday-medicines']?.sectionMeta?.titleBn || 'প্রতিদিনের প্রয়োজনীয় ওষুধ'}
            items={
              Array.isArray(v2Sections['everyday-medicines']?.items) &&
              v2Sections['everyday-medicines'].items.length > 0
                ? v2Sections['everyday-medicines'].items
                : everydayItems
            }
            defaultProducts={fallbackSections[0]?.products}
            showDiscountRibbon={false}
            badgePattern={['Top Seller', 'New', 'Most Picked']}
            targetVertical="pharmacy"
            seeAllSubCategory="Everyday Medicines"
          />
        </>
      )}

      {/* 11. Mother & Baby Care Section */}
      {isV2SectionVisible('mother-baby') && (
        <>
          <SectionTopBanner banner={getV2SectionBanner('mother-baby')} vertical="pharmacy" />
          <ProductDealCarousel
            title={v2Sections['mother-baby']?.sectionMeta?.title || 'Mother & Baby Care'}
            titleBn={v2Sections['mother-baby']?.sectionMeta?.titleBn || 'মা ও শিশু যত্ন'}
            items={
              Array.isArray(v2Sections['mother-baby']?.items) &&
              v2Sections['mother-baby'].items.length > 0
                ? v2Sections['mother-baby'].items
                : motherBabyItems
            }
            defaultProducts={fallbackSections[1]?.products}
            showDiscountRibbon={false}
            badgePattern={['Most Picked', 'Buy & Save', 'Most Picked']}
            targetVertical="pharmacy"
            seeAllSubCategory="Mother & Baby"
          />
        </>
      )}

      {/* 12. Medical Devices & Care Section */}
      {isV2SectionVisible('medical-devices') && (
        <>
          <SectionTopBanner banner={getV2SectionBanner('medical-devices')} vertical="pharmacy" />
          <ProductDealCarousel
            title={v2Sections['medical-devices']?.sectionMeta?.title || 'Medical Devices & Care'}
            titleBn={v2Sections['medical-devices']?.sectionMeta?.titleBn || 'মেডিকেল ডিভাইস ও কেয়ার'}
            items={
              Array.isArray(v2Sections['medical-devices']?.items) &&
              v2Sections['medical-devices'].items.length > 0
                ? v2Sections['medical-devices'].items
                : medicalDevicesItems
            }
            defaultProducts={fallbackSections[2]?.products}
            showDiscountRibbon={false}
            badgePattern={['Most Picked', 'B2G1', '']}
            targetVertical="pharmacy"
            seeAllSubCategory="Medical Devices"
          />
        </>
      )}

      {/* 13. Trending This Week Section */}
      {isV2SectionVisible('trending-this-week') && (
        <>
          <SectionTopBanner banner={getV2SectionBanner('trending-this-week')} vertical="pharmacy" />
          <ProductDealCarousel
            title={v2Sections['trending-this-week']?.sectionMeta?.title || 'Trending This Week 🚀'}
            titleBn={v2Sections['trending-this-week']?.sectionMeta?.titleBn || 'এই সপ্তাহের ট্রেন্ডিং 🚀'}
            items={
              Array.isArray(v2Sections['trending-this-week']?.items) &&
              v2Sections['trending-this-week'].items.length > 0
                ? v2Sections['trending-this-week'].items
                : trendingItems
            }
            defaultProducts={fallbackSections[0]?.products}
            showDiscountRibbon={true}
            badgePattern={['Most Picked']}
            targetVertical="pharmacy"
            seeAllSubCategory="Everyday Medicines"
          />
        </>
      )}

      {/* 14. Today's Featured Finds Section */}
      {isV2SectionVisible('todays-featured-finds') && (
        <>
          <SectionTopBanner banner={getV2SectionBanner('todays-featured-finds')} vertical="pharmacy" />
          <ProductDealCarousel
            title={v2Sections['todays-featured-finds']?.sectionMeta?.title || "Today's Featured Finds"}
            titleBn={v2Sections['todays-featured-finds']?.sectionMeta?.titleBn || 'আজকের বিশেষ কালেকশন'}
            items={
              Array.isArray(v2Sections['todays-featured-finds']?.items) &&
              v2Sections['todays-featured-finds'].items.length > 0
                ? v2Sections['todays-featured-finds'].items
                : healthNutritionItems
            }
            defaultProducts={fallbackSections[3]?.products}
            containerBgColor="#0D3B34"
            titleColor="#FFFFFF"
            showDiscountRibbon={true}
            targetVertical="pharmacy"
            seeAllSubCategory="Vitamins & Nutrition"
          />
        </>
      )}

      {/* 15. Vitamins & Supplements Section */}
      {isV2SectionVisible('vitamins-supplements') && (
        <>
          <SectionTopBanner banner={getV2SectionBanner('vitamins-supplements')} vertical="pharmacy" />
          <ProductDealCarousel
            title={v2Sections['vitamins-supplements']?.sectionMeta?.title || '✨ Vitamins & Supplements'}
            titleBn={v2Sections['vitamins-supplements']?.sectionMeta?.titleBn || '✨ ভিটামিন ও হেলথ সাপ্লিমেন্ট'}
            items={
              Array.isArray(v2Sections['vitamins-supplements']?.items) &&
              v2Sections['vitamins-supplements'].items.length > 0
                ? v2Sections['vitamins-supplements'].items
                : healthNutritionItems
            }
            defaultProducts={fallbackSections[3]?.products}
            showDiscountRibbon={true}
            targetVertical="pharmacy"
            seeAllSubCategory="Vitamins & Nutrition"
          />
        </>
      )}

      {/* 16. Hygiene & Personal Care Section */}
      {isV2SectionVisible('hygiene-personal-care') && (
        <>
          <SectionTopBanner banner={getV2SectionBanner('hygiene-personal-care')} vertical="pharmacy" />
          <ProductDealCarousel
            title={v2Sections['hygiene-personal-care']?.sectionMeta?.title || 'Hygiene & Personal Care'}
            titleBn={v2Sections['hygiene-personal-care']?.sectionMeta?.titleBn || 'হাইজিন ও পার্সোনাল কেয়ার'}
            items={
              Array.isArray(v2Sections['hygiene-personal-care']?.items) &&
              v2Sections['hygiene-personal-care'].items.length > 0
                ? v2Sections['hygiene-personal-care'].items
                : motherBabyItems
            }
            defaultProducts={fallbackSections[1]?.products}
            showDiscountRibbon={true}
            targetVertical="pharmacy"
            seeAllSubCategory="Mother & Baby"
          />
        </>
      )}

      {/* 17. Happy Hour Section */}
      {isV2SectionVisible('happy-hour') && (
        <>
          <SectionTopBanner banner={getV2SectionBanner('happy-hour')} vertical="pharmacy" />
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
            targetVertical="pharmacy"
            homeData={pharmacyFeed}
            categories={deriveTabsFromItems(v2Sections['happy-hour'], resolvedCategories)}
            fallbackCategories={PHARMACY_FALLBACK_CATEGORIES}
            fallbackCatalog={pharmacyFeed?.products}
            items={
              Array.isArray(v2Sections['happy-hour']?.items) && v2Sections['happy-hour'].items.length > 0
                ? v2Sections['happy-hour'].items
                : everydayItems
            }
          />
        </>
      )}

      {/* 18. Highlighted Pharmacy Picks Strip (Soft Cyan-Blue Gradient Band) */}
      <ProductDealCarousel
        hideHeader={true}
        containerGradientColors={
          isDarkMode
            ? ['#0F2933', '#133845', '#0B1F28']
            : ['#F4FCFF', '#DCF6FE', '#A6E5FA']
        }
        items={medicalDevicesItems}
        defaultProducts={fallbackSections[2]?.products}
        showDiscountRibbon={true}
        badgePattern={['Most Picked']}
        targetVertical="pharmacy"
        seeAllSubCategory="Medical Devices"
      />

      {/* 19. Bottom Showcase: bottom-promo, partner-brands & trust-badges */}
      <EcommerceBottomShowcase
        homeData={pharmacyFeed}
        targetVertical="pharmacy"
        onShopNowPress={() => handlePharmacyCategoryClick()}
        bottomPromoData={v2Sections['bottom-promo']?.bottomPromo}
        partnerBrandsData={v2Sections['partner-brands']?.partnerBrands}
        trustBadgesData={v2Sections['trust-badges']?.trustBadges}
      />

      {/* Preserved Interactive Prescription Upload Modal (POST /api/ecommerce/pharmacy/prescriptions) */}
      <PrescriptionUploadModal
        visible={isPrescriptionModalOpen}
        onClose={() => setIsPrescriptionModalOpen(false)}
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
