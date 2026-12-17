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

  const { data: rtkPharmacyFeed } = useGetPharmacyPageFeedQuery();
  const [localPharmacyFeed, setLocalPharmacyFeed] = useState<PharmacyPageFeed | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isPrescriptionModalOpen, setIsPrescriptionModalOpen] = useState<boolean>(false);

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

      {/* 2. Favourite Categories 2-Row Unified Carousel */}
      <FavouriteCategoriesCarousel
        categories={resolvedCategories}
        fallbackCategories={PHARMACY_FALLBACK_CATEGORIES}
        targetVertical="pharmacy"
        onCategoryPress={(cat) => {
          if (onCategoryPress) onCategoryPress(cat.id);
          handlePharmacyCategoryClick(cat.name);
        }}
      />

      {/* 3. Preserved Upload Prescription Promotional Banner */}
      <PharmacyPrescriptionBanner
        presBanner={presBanner}
        onUploadPress={handleOpenPrescriptionModal}
      />

      {/* 4. Recommended for you Section */}
      <FlashDeal
        items={everydayItems}
        fallbackItems={fallbackSections[0]?.products}
        targetVertical="pharmacy"
        title={isBangla ? 'আপনার জন্য প্রস্তাবিত' : 'Recommended for you'}
      />

      {/* 5. Weekday Deals Section (Red Banner, Pharmacy Category Tabs, Countdown, Overlapping Cards) */}
      <WeekdayDeals
        title={isBangla ? 'উইকডে ডিলস!!!' : 'Weekday Deals!!!'}
        targetVertical="pharmacy"
        homeData={pharmacyFeed}
        categories={resolvedCategories}
        fallbackCategories={PHARMACY_FALLBACK_CATEGORIES}
        fallbackCatalog={pharmacyFeed?.products}
        items={everydayItems}
      />

      {/* 6. First Single Promo Banner Section */}
      <PromoSingleBanner
        banner={pharmacyFeed?.promoWidgets?.banner1}
        onPress={() => handlePharmacyCategoryClick()}
      />

      {/* 7. Refresh with Himalaya Section */}
      <ProductDealCarousel
        title="Refresh with Himalaya"
        titleBn="হিমালয়ার সাথে ফ্রেশ থাকুন"
        items={healthNutritionItems}
        defaultProducts={fallbackSections[3]?.products}
        targetVertical="pharmacy"
        seeAllSubCategory="Vitamins & Nutrition"
      />

      {/* 8. Hot & Trending Right Now Section */}
      <ProductDealCarousel
        title="Hot & Trending Right Now 🔥"
        titleBn="এই মুহূর্তে ট্রেন্ডিং 🔥"
        items={trendingItems}
        defaultProducts={fallbackSections[0]?.products}
        targetVertical="pharmacy"
        seeAllSubCategory="Everyday Medicines"
      />

      {/* 9. Second Single Promo Banner Section ("BEST DEALS!") */}
      <PromoSingleBanner
        banner={pharmacyFeed?.promoWidgets?.banner2}
        localAsset={require('../../../assets/banners/best_deals_banner.png')}
        height={145}
        onPress={handleExploreOffers}
      />

      {/* 10. Everyday Medicines Section */}
      <ProductDealCarousel
        title="Everyday Medicines"
        titleBn="প্রতিদিনের প্রয়োজনীয় ওষুধ"
        items={everydayItems}
        defaultProducts={fallbackSections[0]?.products}
        showDiscountRibbon={false}
        badgePattern={['Top Seller', 'New', 'Most Picked']}
        targetVertical="pharmacy"
        seeAllSubCategory="Everyday Medicines"
      />

      {/* 11. Mother & Baby Care Section */}
      <ProductDealCarousel
        title="Mother & Baby Care"
        titleBn="মা ও শিশু যত্ন"
        items={motherBabyItems}
        defaultProducts={fallbackSections[1]?.products}
        showDiscountRibbon={false}
        badgePattern={['Most Picked', 'Buy & Save', 'Most Picked']}
        targetVertical="pharmacy"
        seeAllSubCategory="Mother & Baby"
      />

      {/* 12. Medical Devices & Care Section */}
      <ProductDealCarousel
        title="Medical Devices & Care"
        titleBn="মেডিকেল ডিভাইস ও কেয়ার"
        items={medicalDevicesItems}
        defaultProducts={fallbackSections[2]?.products}
        showDiscountRibbon={false}
        badgePattern={['Most Picked', 'B2G1', '']}
        targetVertical="pharmacy"
        seeAllSubCategory="Medical Devices"
      />

      {/* 13. Trending This Week 🚀 Section */}
      <ProductDealCarousel
        title="Trending This Week 🚀"
        titleBn="এই সপ্তাহের ট্রেন্ডিং 🚀"
        items={trendingItems}
        defaultProducts={fallbackSections[0]?.products}
        showDiscountRibbon={true}
        badgePattern={['Most Picked']}
        targetVertical="pharmacy"
        seeAllSubCategory="Everyday Medicines"
      />

      {/* 14. Today's Featured Finds Section (Dark Teal/Green Background) */}
      <ProductDealCarousel
        title="Today's Featured Finds"
        titleBn="আজকের বিশেষ কালেকশন"
        items={healthNutritionItems}
        defaultProducts={fallbackSections[3]?.products}
        containerBgColor="#0D3B34"
        titleColor="#FFFFFF"
        showDiscountRibbon={true}
        targetVertical="pharmacy"
        seeAllSubCategory="Vitamins & Nutrition"
      />

      {/* 15. ✨ Vitamins & Supplements Section */}
      <ProductDealCarousel
        title="✨ Vitamins & Supplements"
        titleBn="✨ ভিটামিন ও হেলথ সাপ্লিমেন্ট"
        items={healthNutritionItems}
        defaultProducts={fallbackSections[3]?.products}
        showDiscountRibbon={true}
        targetVertical="pharmacy"
        seeAllSubCategory="Vitamins & Nutrition"
      />

      {/* 16. Baby & Hygiene Essentials Section */}
      <ProductDealCarousel
        title="Hygiene & Personal Care"
        titleBn="হাইজিন ও পার্সোনাল কেয়ার"
        items={motherBabyItems}
        defaultProducts={fallbackSections[1]?.products}
        showDiscountRibbon={true}
        targetVertical="pharmacy"
        seeAllSubCategory="Mother & Baby"
      />

      {/* 17. Happy Hour Section (Red Banner, Pharmacy Categories, Countdown, Overlapping Cards) */}
      <WeekdayDeals
        title={isBangla ? 'হ্যাপি আওয়ার!!!' : 'Happy Hour!!!'}
        hideDays={true}
        initialCountdown={{ days: 0, hours: 13, minutes: 10, seconds: 34 }}
        reverseCategories={true}
        showCardBadge={false}
        targetVertical="pharmacy"
        homeData={pharmacyFeed}
        categories={resolvedCategories}
        fallbackCategories={PHARMACY_FALLBACK_CATEGORIES}
        fallbackCatalog={pharmacyFeed?.products}
        items={everydayItems}
      />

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

      {/* 19. Bottom Showcase: Essentials Banner, Mother & Baby + Medical Devices Cards, Pharma Company Logos & Trust Badges */}
      <EcommerceBottomShowcase
        homeData={pharmacyFeed}
        targetVertical="pharmacy"
        onShopNowPress={() => handlePharmacyCategoryClick()}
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
