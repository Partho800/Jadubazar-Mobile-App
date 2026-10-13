import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ActivityIndicator } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useCategory } from '../../context/CategoryContext';
import { useTheme } from '../../context/ThemeContext';
import { cartStore } from '../../store/cartStore';
import { foodService, FoodPageFeed } from '../../api/services/food.service';
import { useGetFoodPageFeedQuery } from '../../api/rtk/foodApi';

import { FoodHero } from './FoodHero';
import { FoodDeliveryBanner } from './FoodDeliveryBanner';
import { FoodFavouriteCuisines } from './FoodFavouriteCuisines';
import { FoodBannerCarousel } from './FoodBannerCarousel';
import { FoodYourDailyDeals } from './FoodYourDailyDeals';
import { FoodPopularKitchens } from './FoodPopularKitchens';
import { FoodPopularSpecials } from './FoodPopularSpecials';
import { FoodPreOrderPlatters } from './FoodPreOrderPlatters';
import { FoodAuthenticKacchi } from './FoodAuthenticKacchi';
import { FoodGourmetBurgers } from './FoodGourmetBurgers';
import { FoodDessertsShakes } from './FoodDessertsShakes';
import { FoodTrustFeatures } from './FoodTrustFeatures';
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
  const navigation = useNavigation<any>();
  const { setActiveCategory, setActiveSubCategory } = useCategory();
  const { isDarkMode } = useTheme();

  const { data: rtkFoodFeed } = useGetFoodPageFeedQuery();
  const [localFoodFeed, setLocalFoodFeed] = useState<FoodPageFeed | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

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
      navigation.navigate('CategoriesTab');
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
      {/* 1. Hero Section */}
      <FoodHero
        heroData={foodFeed?.hero}
        onOrderOnlinePress={onOrderOnlinePress || (() => handleFoodCategoryClick())}
        onViewMenuPress={onViewMenuPress || (() => handleFoodCategoryClick())}
      />

      {/* 2. Delivery Location & Search Bar */}
      <FoodDeliveryBanner />

      {/* 3. Favourite Cuisines Carousel (From GET /api/ecommerce/food/categories) */}
      <FoodFavouriteCuisines
        categories={foodFeed?.categories}
        onCuisinePress={(item) =>
          handleFoodCategoryClick(item.title ? item.title.replace(/[^\w\s]/gi, '').trim() : undefined)
        }
        onAllCuisinesPress={() => handleFoodCategoryClick()}
      />

      {/* 4. Banner Carousel Slider (From live ERP data.dealsBanner & data.settings.dailyDeals) */}
      <FoodBannerCarousel
        banners={foodFeed?.banners}
        dealsBanner={foodFeed?.dealsBanner}
        dailyDeals={foodFeed?.dailyDeals}
        onBannerPress={(slide) => {
          if (slide.link) {
            if (slide.link.includes('pizza')) {
              handleFoodCategoryClick('Pizza');
            } else if (slide.link.includes('biryani')) {
              handleFoodCategoryClick('Biriyani');
            } else if (slide.link.includes('flash') || slide.link.includes('promo')) {
              handleFoodCategoryClick('Deals');
            } else {
              handleFoodCategoryClick();
            }
          } else {
            handleFoodCategoryClick();
          }
        }}
      />

      {/* 5. Your Daily Deals Carousel */}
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

      {/* 6. Popular Kitchens & Restaurants (From GET /api/ecommerce/food/restaurants) */}
      <FoodPopularKitchens
        restaurants={foodFeed?.restaurants}
        onKitchenPress={(kitchen) => handleFoodCategoryClick(kitchen.name)}
        onMenuPress={(kitchen) => handleFoodCategoryClick(kitchen.name)}
      />

      {/* 7. Popular Dishes & Chef Specials (From GET /api/ecommerce/food/dishes) */}
      <FoodPopularSpecials
        dishes={foodFeed?.specialDishes}
        onAddToCart={handleAddToCart}
        onViewAllPress={() => handleFoodCategoryClick()}
      />

      {/* 8. Special 24h Advance Pre-Order Platters */}
      <FoodPreOrderPlatters
        platters={foodFeed?.preorderDishes}
        onPreOrderPress={handleAddToCart}
        onViewAllPress={() => handleFoodCategoryClick('Pre-Order Platters')}
      />

      {/* 9. Authentic Kacchi, Biryani & Mughlai Platters */}
      <FoodAuthenticKacchi
        items={foodFeed?.kacchiDishes}
        onAddToCart={handleAddToCart}
        onViewAllPress={() => handleFoodCategoryClick('Biriyani')}
      />

      {/* 10. Gourmet Smash Burgers, Pizza & Italian */}
      <FoodGourmetBurgers
        items={foodFeed?.burgerDishes}
        onAddToCart={handleAddToCart}
        onViewAllPress={() => handleFoodCategoryClick('Burger')}
      />

      {/* 11. Desserts, Shakes & Sweet Treats */}
      <FoodDessertsShakes
        items={foodFeed?.dessertDishes}
        onAddToCart={handleAddToCart}
        onViewAllPress={() => handleFoodCategoryClick('Desserts & Shakes')}
      />

      {/* 12. Trust & Service Features (1 tab 2 cards layout) */}
      <FoodTrustFeatures />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
  },
});
