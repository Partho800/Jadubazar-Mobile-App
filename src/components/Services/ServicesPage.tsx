import React from 'react';
import { View, ActivityIndicator } from 'react-native';
import { ServicesHeroCarousel } from './ServicesHeroCarousel';
import { ServicesBrowseByAreas } from './ServicesBrowseByAreas';
import { ServicesDeepCleaningBanner } from './ServicesDeepCleaningBanner';
import { ServicesPopularBooking } from './ServicesPopularBooking';
import { ServicesApplianceCare } from './ServicesApplianceCare';
import { ServicesPlumbingSanitary } from './ServicesPlumbingSanitary';
import { ServicesEmergencyExpress } from './ServicesEmergencyExpress';
import { ServicesElectricalWiring } from './ServicesElectricalWiring';
import { ServicesDeepCleaningPest } from './ServicesDeepCleaningPest';
import { ServicesCarpentryPainting } from './ServicesCarpentryPainting';
import { ServicesPersonalCareSalon } from './ServicesPersonalCareSalon';
import { ServicesLaundryDoorstep } from './ServicesLaundryDoorstep';
import { ServicesSubscriptionPackages } from './ServicesSubscriptionPackages';
import { useService } from '../../context/ServiceContext';
import { useGetServicesHomeQuery } from '../../api/rtk/servicesApi';
import { resolveImageUrl } from '../../api/config';
import { ServicesSkeleton } from '../common/Skeleton';
import { cartStore } from '../../store/cartStore';
import { rootNavigate } from '../../navigation/navigationRef';

interface ServicesPageProps {
  onExploreServicesPress?: () => void;
  onAreaPress?: (areaId: string) => void;
  onBookServicePress?: () => void;
  onServiceBookPress?: (serviceId: string) => void;
}

export const ServicesPage: React.FC<ServicesPageProps> = ({
  onExploreServicesPress,
  onAreaPress,
  onBookServicePress,
  onServiceBookPress,
}) => {
  const { openServiceDetails } = useService();
  const { data: homeData, isLoading } = useGetServicesHomeQuery();

  const feed: any = (homeData as any)?.data || homeData || {};

  const handleServiceCardClick = (serviceOrId?: any) => {
    if (serviceOrId && typeof serviceOrId === 'object') {
      openServiceDetails({
        id: serviceOrId.id,
        categoryTag: serviceOrId.category || serviceOrId.categoryTag,
        title: serviceOrId.title || serviceOrId.defaultTitle || serviceOrId.name,
        description: serviceOrId.description || serviceOrId.defaultSub || serviceOrId.sub || serviceOrId.subtitle,
        rating: serviceOrId.rating,
        duration: serviceOrId.duration,
        price: serviceOrId.price,
        imageUrl: resolveImageUrl(serviceOrId.image || serviceOrId.imageUrl),
      });
    } else {
      openServiceDetails();
    }
    if (onServiceBookPress && typeof serviceOrId === 'string') {
      onServiceBookPress(serviceOrId);
    }
    if (onBookServicePress) {
      onBookServicePress();
    }
  };

  const handleDirectCheckout = (serviceOrId?: any) => {
    if (!serviceOrId || typeof serviceOrId !== 'object') return;
    const rawPrice = serviceOrId.price;
    const numericPrice =
      typeof rawPrice === 'number'
        ? rawPrice
        : parseFloat(String(rawPrice || 0).replace(/[^0-9.]/g, '')) || 500;

    cartStore.addItem({
      id: serviceOrId.id || `srv-${Date.now()}`,
      name: serviceOrId.title || serviceOrId.defaultTitle || serviceOrId.name || 'Home Service',
      price: numericPrice,
      image: resolveImageUrl(serviceOrId.image || serviceOrId.imageUrl) || '',
      category: 'services',
    });

    rootNavigate('CheckoutTab');
  };

  if (isLoading && !homeData) {
    return <ServicesSkeleton />;
  }

  return (
    <View className="flex-1 w-full">
      {/* 1. Services Hero Image Carousel (Only Hero Images from API) */}
      <ServicesHeroCarousel bannerData={feed?.banner || feed?.settings?.heroBanner || feed?.hero || feed?.data?.banner} />

      {/* 2. Browse by Service Areas Grid Section */}
      <ServicesBrowseByAreas
        categories={feed?.categories}
        onAreaPress={onAreaPress}
      />

      {/* 3. Deep Home Cleaning Promo Banner Section */}
      <ServicesDeepCleaningBanner
        promotion={feed?.promotions?.[0]}
        onBookServicePress={(promo) => handleServiceCardClick(promo)}
      />

      {/* 4. Popular Booking Services (2 Cards Per Line Grid) Section */}
      <ServicesPopularBooking
        items={feed?.popularServices}
        onServiceBookPress={handleServiceCardClick}
        onDirectCheckoutPress={handleDirectCheckout}
      />

      {/* 5. AC Repair & Home Appliance Care Carousel Section */}
      <ServicesApplianceCare
        items={feed?.applianceRepair}
        onServicePress={handleServiceCardClick}
        onDirectCheckoutPress={handleDirectCheckout}
      />

      {/* 6. Emergency Plumbing & Sanitary Solutions Carousel Section */}
      <ServicesPlumbingSanitary
        items={feed?.plumbing}
        onServicePress={handleServiceCardClick}
        onDirectCheckoutPress={handleDirectCheckout}
      />

      {/* 7. Emergency 30-Min Express Tech Dispatch Banner Section */}
      <ServicesEmergencyExpress
        emergencyBanner={feed?.emergencyBanner}
        onBookElectricianPress={() =>
          handleServiceCardClick({
            id: 'emerg_elec',
            title: '30-Min Emergency Electrician Dispatch',
            category: 'Emergency Express',
            price: 500,
          })
        }
        onBookPlumberPress={() =>
          handleServiceCardClick({
            id: 'emerg_plumb',
            title: '30-Min Emergency Plumber Dispatch',
            category: 'Emergency Express',
            price: 500,
          })
        }
      />

      {/* 8. Expert Electrical & House Wiring Carousel Section */}
      <ServicesElectricalWiring
        items={feed?.electrical}
        onServicePress={handleServiceCardClick}
        onDirectCheckoutPress={handleDirectCheckout}
      />

      {/* 9. Home Deep Cleaning & Pest Eradication Carousel Section */}
      <ServicesDeepCleaningPest
        items={feed?.cleaning}
        onServicePress={handleServiceCardClick}
        onDirectCheckoutPress={handleDirectCheckout}
      />

      {/* 10. Carpentry, Wall Painting & Fitting Carousel Section */}
      <ServicesCarpentryPainting
        items={feed?.homeImprovement}
        onServicePress={handleServiceCardClick}
        onDirectCheckoutPress={handleDirectCheckout}
      />

      {/* 11. Personal Care & Home Salon Carousel Section */}
      <ServicesPersonalCareSalon
        items={feed?.personalCare}
        onServicePress={handleServiceCardClick}
        onDirectCheckoutPress={handleDirectCheckout}
      />

      {/* 12. Laundry & Doorstep Services Carousel Section */}
      <ServicesLaundryDoorstep
        items={feed?.otherServices}
        onServicePress={handleServiceCardClick}
        onDirectCheckoutPress={handleDirectCheckout}
      />

      {/* 13. Service Subscription Packages (Build Your Own Service Plan) Section */}
      <ServicesSubscriptionPackages
        subscriptions={feed?.subscriptions}
        onSelectMonthlyPlan={(plan) =>
          handleServiceCardClick({
            id: plan?.id || 'plan_monthly',
            title: plan?.name || 'Monthly Subscription Plan',
            category: 'Subscription',
            price: plan?.price || 1499,
          })
        }
        onSelectYearlyPlan={(plan) =>
          handleServiceCardClick({
            id: plan?.id || 'plan_yearly',
            title: plan?.name || 'Yearly VIP Subscription Plan',
            category: 'Subscription',
            price: plan?.price || 14999,
          })
        }
      />
    </View>
  );
};
