import React, { useState, useEffect } from 'react';
import { View, Image, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useCategory } from '../../context/CategoryContext';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { rootNavigate } from '../../navigation/navigationRef';
import { AppText as Text } from '../common/AppText';
import { pharmacyService, PharmacyPageFeed } from '../../api/services/pharmacy.service';
import { useGetPharmacyPageFeedQuery } from '../../api/rtk/pharmacyApi';

import { PharmacyHero } from './PharmacyHero';
import { PharmacyShopByCategory } from './PharmacyShopByCategory';
import { PharmacyPrescriptionBanner } from './PharmacyPrescriptionBanner';
import { PharmacyProductSections } from './PharmacyProductSections';
import { PharmacyHealthcareServices } from './PharmacyHealthcareServices';
import { PharmacyTrustFeatures } from './PharmacyTrustFeatures';
import { PrescriptionUploadModal } from './PrescriptionUploadModal';
import { PharmacySkeleton } from '../common/Skeleton';

interface PharmacyPageProps {
  onShopMedicinesPress?: () => void;
  onUploadPrescriptionPress?: () => void;
  onCategoryPress?: (categoryId: string) => void;
  onViewAllCategoriesPress?: () => void;
  onServicePress?: (serviceId: string) => void;
}

export const PharmacyPage: React.FC<PharmacyPageProps> = ({
  onShopMedicinesPress,
  onUploadPrescriptionPress,
  onCategoryPress,
  onViewAllCategoriesPress,
  onServicePress,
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

  const presBanner = pharmacyFeed?.prescriptionBanner;

  if (isLoading && !pharmacyFeed) {
    return <PharmacySkeleton />;
  }

  return (
    <View className="flex-1 w-full">
      {/* 1. Pharmacy Hero Section (Live ERP data.banner) */}
      <PharmacyHero
        heroData={pharmacyFeed?.hero}
        onShopMedicinesPress={onShopMedicinesPress}
        onUploadPrescriptionPress={handleOpenPrescriptionModal}
      />

      {/* 2. Pharmacy Shop by Category Section (Live ERP data.categories & data.groups) */}
      <PharmacyShopByCategory
        categories={pharmacyFeed?.categories}
        groups={pharmacyFeed?.groups}
        onCategoryPress={(catId) => {
          if (onCategoryPress) onCategoryPress(catId);
          handlePharmacyCategoryClick(catId);
        }}
        onViewAllPress={() => {
          if (onViewAllCategoriesPress) onViewAllCategoriesPress();
          handlePharmacyCategoryClick();
        }}
      />

      {/* 3. Quick Prescription Upload Promotional Banner */}
      <PharmacyPrescriptionBanner
        presBanner={presBanner}
        onUploadPress={handleOpenPrescriptionModal}
      />

      {/* 4. Product Carousel Sections (Live ERP data.everydayMedicines, motherBaby, medicalDevices, healthNutrition) */}
      <PharmacyProductSections
        products={pharmacyFeed?.products}
        everydayMedicines={pharmacyFeed?.everydayMedicines}
        motherBaby={pharmacyFeed?.motherBaby}
        medicalDevices={pharmacyFeed?.medicalDevices}
        healthNutrition={pharmacyFeed?.healthNutrition}
      />

      {/* 5. Healthcare Services Section (Live ERP data.services) */}
      <PharmacyHealthcareServices
        services={pharmacyFeed?.services}
        onServicePress={onServicePress}
      />

      {/* 6. Trust & Guarantee 2x2 Features Grid Section (Live ERP data.trustIndicators) */}
      <PharmacyTrustFeatures trustIndicators={pharmacyFeed?.trustIndicators} />

      {/* 7. Interactive Prescription Upload Modal (POST /api/ecommerce/pharmacy/prescriptions) */}
      <PrescriptionUploadModal
        visible={isPrescriptionModalOpen}
        onClose={() => setIsPrescriptionModalOpen(false)}
      />
    </View>
  );
};
