import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ActivityIndicator } from 'react-native';
import { rootNavigate } from '../../navigation/navigationRef';
import { useCategory } from '../../context/CategoryContext';
import { useTheme } from '../../context/ThemeContext';
import { cartStore } from '../../store/cartStore';
import { foodService, FoodPageFeed } from '../../api/services/food.service';
import { useGetFoodPageFeedQuery } from '../../api/rtk/foodApi';
import { apiRequest } from '../../api/client';
import { resolveImageUrl } from '../../api/config';
import { SectionTopBanner } from '../common/SectionTopBanner';
import { useVerticalSectionBanners } from '../../hooks/useVerticalSectionBanners';

import { FoodHeroCarousel } from './FoodHeroCarousel';
import { FoodFavouriteCuisines } from './FoodFavouriteCuisines';
import { FoodYourDailyDeals } from './FoodYourDailyDeals';
import { FoodPopularSpecials } from './FoodPopularSpecials';
import { FoodPreOrderPlatters } from './FoodPreOrderPlatters';
import { FoodDeliverySkeleton } from '../common/Skeleton';

interface FoodDeliveryPageProps {
  onOrderOnlinePress?: () => void;
  onViewMenuPress?: () => void;
  onAddToCart?: (item: any) => void;
}

export const FoodDeliveryPage: React.FC<FoodDeliveryPageProps> = ({
  onOrderOnlinePress,
  onViewMenuPress,
  onAddToCart: externalAddToCart,
}) => {
  const { setActiveCategory, setActiveSubCategory } = useCategory();
  const { isDarkMode } = useTheme();
  const { isSectionVisible, getSectionBanner } = useVerticalSectionBanners('food');

  const { data: rtkFoodFeed } = useGetFoodPageFeedQuery();
  const [localFoodFeed, setLocalFoodFeed] = useState<FoodPageFeed | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [preOrderSection, setPreOrderSection] = useState<{
    platters?: any[];
    items?: any[];
    sectionEnabled?: boolean;
    sectionBanner?: { image?: string; link?: string } | null;
    sectionMeta?: { title?: string; titleBn?: string };
  } | null>(null);

  useEffect(() => {
    let isMounted = true;
    apiRequest<any>('/food/home/pre-order?platform=mobile', { method: 'GET' })
      .then((res) => {
        if (isMounted && res?.success) {
          setPreOrderSection(res);
        }
      })
      .catch(() => {});
    return () => {
      isMounted = false;
    };
  }, []);

  const foodFeed = rtkFoodFeed || localFoodFeed;

  // Fetch live food page data from ERP API endpoints (fallback if RTK query not yet populated)
  useEffect(() => {
    if (!rtkFoodFeed) {
      let isMounted = true;
      setIsLoading(true);

      foodService
        .getFoodPageFeed()
        .then((feed) => {
          if (isMounted && feed) {
            setLocalFoodFeed(feed);
          }
        })
        .catch((err) => {
          console.warn('[FoodDeliveryPage] Failed to fetch food page feed:', err);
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
  }, [rtkFoodFeed]);

  const handleFoodCategoryClick = (subCatName?: string) => {
    setActiveCategory('food');
    setActiveSubCategory(subCatName || null);
    try {
      rootNavigate('CategoriesTab');
    } catch (e) {}
  };

  const handleAddToCart = (item: any) => {
    if (!item) return;

    if (externalAddToCart) {
      externalAddToCart(item);
    }
  };

  if (isLoading && !foodFeed) {
    return <FoodDeliverySkeleton />;
  }

  return (
    <View style={styles.container}>
      {/* 1. Food Hero Image Carousel (Only Hero Images from API) */}
      <FoodHeroCarousel heroData={foodFeed?.hero} />

      {/* 2. Favourite Cuisines Carousel (From GET /api/ecommerce/food/categories) */}
      <FoodFavouriteCuisines
        categories={foodFeed?.categories}
        onCuisinePress={(item) =>
          handleFoodCategoryClick(item.title ? item.title.replace(/[^\w\s]/gi, '').trim() : undefined)
        }
        onAllCuisinesPress={() => handleFoodCategoryClick()}
      />

      {/* 4. Your Daily Deals Carousel */}
      <FoodYourDailyDeals
        dailyDeals={foodFeed?.dailyDeals}
        dealsBanner={foodFeed?.dealsBanner}
        onDealPress={(deal) => {
          if (deal.price) {
            handleAddToCart({
              id: deal.id,
              name: deal.dealTitle || deal.subtitle || deal.title,
              price: deal.price,
              originalPrice: deal.prevPrice,
              image: deal.imageUrl,
            });
          } else {
            handleFoodCategoryClick();
          }
        }}
      />

      {/* 5. Special 24h Advance Pre-Order Platters (Shared Web = Mobile /food/home/pre-order) */}
      {isSectionVisible('pre-order') && preOrderSection?.sectionEnabled !== false && (
        <>
          <SectionTopBanner
            banner={
              preOrderSection?.sectionBanner?.image
                ? {
                    image: resolveImageUrl(preOrderSection.sectionBanner.image),
                    link: preOrderSection.sectionBanner.link || null,
                  }
                : getSectionBanner('pre-order')
            }
            vertical="food"
          />
          <FoodPreOrderPlatters
            title={preOrderSection?.sectionMeta?.title}
            titleBn={preOrderSection?.sectionMeta?.titleBn}
            platters={
              Array.isArray(preOrderSection?.platters) && preOrderSection.platters.length > 0
                ? preOrderSection.platters
                : Array.isArray(preOrderSection?.items) && preOrderSection.items.length > 0
                ? preOrderSection.items
                : foodFeed?.preorderDishes
            }
            suggestedProducts={[
              ...(foodFeed?.specialDishes || []),
              ...(foodFeed?.kacchiDishes || []),
              ...(foodFeed?.burgerDishes || []),
              ...(foodFeed?.dessertDishes || []),
            ]}
            onPreOrderPress={handleAddToCart}
            onViewAllPress={() => handleFoodCategoryClick('Pre-Order Platters')}
          />
        </>
      )}

      {/* Popular Dishes & Chef Specials (From GET /api/ecommerce/food/dishes) */}
      <FoodPopularSpecials
        dishes={foodFeed?.specialDishes}
        onAddToCart={handleAddToCart}
        onViewAllPress={() => handleFoodCategoryClick()}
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
