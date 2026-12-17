import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  View,
  ScrollView,
  Image,
  TouchableOpacity,
  useWindowDimensions,
  NativeSyntheticEvent,
  NativeScrollEvent,
  StyleSheet,
} from 'react-native';
import { apiRequest } from '../../api/client';
import { API_ENDPOINTS } from '../../api/endpoints';
import { resolveImageUrl } from '../../api/config';
import { rootNavigate } from '../../navigation/navigationRef';
import { useCategory } from '../../context/CategoryContext';

interface HeroImageApiResponse {
  success?: boolean;
  vertical?: string;
  enabled?: boolean;
  active?: boolean;
  image?: string | null;
  images?: string[];
}

interface EcommerceHeroCarouselProps {
  vertical?: 'retail' | 'grocery' | 'food' | 'pharmacy' | 'services';
  bannerData?: any;
  homeData?: any;
  fallbackBanners?: string[];
  onBannerPress?: () => void;
}

// Curated high-resolution e-commerce promotion banners for fallback
const DEFAULT_ECOMMERCE_BANNERS = [
  // 1. FMCG & Winter Care (matches Unilever / Winter Mania promotional theme)
  'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=1200&q=80',
  // 2. Electronics & Smart Gadgets mega deals
  'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1200&q=80',
  // 3. Trendy Fashion & Apparel New Season collection
  'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1200&q=80',
  // 4. Grocery & Daily Essentials Discounts
  'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1200&q=80',
  // 5. Home Decor & Cozy Living Savings
  'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1200&q=80',
];

export const EcommerceHeroCarousel: React.FC<EcommerceHeroCarouselProps> = ({
  vertical,
  bannerData,
  homeData,
  fallbackBanners = DEFAULT_ECOMMERCE_BANNERS,
  onBannerPress,
}) => {
  const { width } = useWindowDimensions();
  const { activeCategoryColor } = useCategory();
  const [activeIndex, setActiveIndex] = useState(0);
  const [heroApiData, setHeroApiData] = useState<HeroImageApiResponse | null>(null);
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});
  const scrollRef = useRef<any>(null);
  const autoScrollTimer = useRef<any>(null);

  useEffect(() => {
    if (!vertical) {
      setHeroApiData(null);
      return;
    }
    let isMounted = true;
    apiRequest<HeroImageApiResponse>(API_ENDPOINTS.MOBILE.HERO_IMAGE(vertical), {
      method: 'GET',
    })
      .then((res) => {
        if (isMounted && res?.success) {
          setHeroApiData(res);
        }
      })
      .catch(() => {
        // Fallback silently to bannerData / homeData
      });
    return () => {
      isMounted = false;
    };
  }, [vertical]);

  // Responsive width and height for image carousel matching the screenshot
  const bannerWidth = Math.min(width - 24, 1200);
  const bannerHeight = width >= 768 ? 320 : width >= 480 ? 230 : 190;

  // Extract Hero Section's images from dedicated mobile hero-image API first, with graceful fallbacks
  const images = useMemo(() => {
    if (heroApiData?.success) {
      if (heroApiData.enabled === false || heroApiData.active === false) {
        return [];
      }
      const apiList: string[] = [];
      if (Array.isArray(heroApiData.images)) {
        heroApiData.images.forEach((url) => {
          if (typeof url === 'string' && url.trim().length > 0) {
            apiList.push(resolveImageUrl(url));
          }
        });
      }
      if (apiList.length === 0 && typeof heroApiData.image === 'string' && heroApiData.image.trim().length > 0) {
        apiList.push(resolveImageUrl(heroApiData.image));
      }
      const uniqueApi = Array.from(
        new Set(apiList.filter((u) => u.trim().length > 0 && !failedUrls[u]))
      );
      if (uniqueApi.length > 0) {
        return uniqueApi;
      }
      // If all server URLs returned 404 / failed to load, show fallback banners instead of a blank box
      return fallbackBanners.filter((u) => !failedUrls[u]);
    }

    const list: string[] = [];
    const heroBanner = bannerData || homeData?.banner || homeData?.settings?.heroBanner;

    if (heroBanner) {
      if (Array.isArray(heroBanner.images)) {
        heroBanner.images.forEach((img: any) => {
          const url = typeof img === 'string' ? img : img?.url || img?.image || img?.imageUrl || img?.bgImage;
          if (url) list.push(resolveImageUrl(url));
        });
      }
      const heroImg = heroBanner.bgImage || heroBanner.image || heroBanner.imageUrl;
      if (heroImg && typeof heroImg === 'string') {
        list.push(resolveImageUrl(heroImg));
      }
    }

    if (homeData?.topBanner) {
      const b1 = homeData.topBanner.banner1?.image;
      const b2 = homeData.topBanner.banner2?.image;
      if (b1) list.push(resolveImageUrl(b1));
      if (b2) list.push(resolveImageUrl(b2));
    }

    if (Array.isArray(homeData?.promoBanners)) {
      homeData.promoBanners.forEach((b: any) => {
        const url = typeof b === 'string' ? b : b?.image || b?.imageUrl;
        if (url) list.push(resolveImageUrl(url));
      });
    }

    // Deduplicate and filter out empty strings
    const uniqueImages = Array.from(new Set(list.filter((u) => typeof u === 'string' && u.trim().length > 0)));

    // Ensure we have at least 5 banners matching the 5 dots in the design
    if (uniqueImages.length < 5) {
      fallbackBanners.forEach((fallbackUrl) => {
        if (uniqueImages.length < 5 && !uniqueImages.includes(fallbackUrl)) {
          uniqueImages.push(fallbackUrl);
        }
      });
    }

    return uniqueImages.filter((u) => !failedUrls[u]);
  }, [heroApiData, bannerData, homeData, fallbackBanners, failedUrls]);

  useEffect(() => {
    if (activeIndex >= images.length && images.length > 0) {
      setActiveIndex(0);
      scrollRef.current?.scrollTo({ x: 0, animated: false });
    }
  }, [images.length, activeIndex]);

  // Handle manual scroll pagination
  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const contentOffsetX = event.nativeEvent.contentOffset.x;
    const index = Math.round(contentOffsetX / bannerWidth);
    if (index >= 0 && index < images.length && index !== activeIndex) {
      setActiveIndex(index);
    }
  };

  // Auto-slide carousel every 3.5 seconds
  useEffect(() => {
    if (images.length <= 1) return;

    autoScrollTimer.current = setInterval(() => {
      setActiveIndex((prev) => {
        const next = prev === images.length - 1 ? 0 : prev + 1;
        scrollRef.current?.scrollTo({ x: next * bannerWidth, animated: true });
        return next;
      });
    }, 3500);

    return () => {
      if (autoScrollTimer.current) {
        clearInterval(autoScrollTimer.current);
      }
    };
  }, [bannerWidth, images.length]);

  const handlePress = () => {
    if (onBannerPress) {
      onBannerPress();
    } else {
      try {
        rootNavigate('OffersTab');
      } catch (e) {}
    }
  };

  if (images.length === 0) {
    return null;
  }

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.card,
          { width: bannerWidth, height: bannerHeight },
        ]}
      >
        <ScrollView
          ref={scrollRef}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onScroll={handleScroll}
          scrollEventThrottle={16}
          style={{ width: bannerWidth, height: bannerHeight }}
        >
          {images.map((imgUri, idx) => (
            <TouchableOpacity
              key={`${imgUri}-${idx}`}
              activeOpacity={0.95}
              onPress={handlePress}
              style={{ width: bannerWidth, height: bannerHeight }}
            >
              <Image
                source={{ uri: imgUri }}
                style={{ width: bannerWidth, height: bannerHeight }}
                resizeMode="cover"
                onError={() => {
                  setFailedUrls((prev) => (prev[imgUri] ? prev : { ...prev, [imgUri]: true }));
                }}
              />
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Carousel Pagination Dots (Matching user's design: circular dots, active dot in RED) */}
        {images.length > 1 && (
          <View
            pointerEvents="none"
            style={styles.dotsContainer}
          >
            {images.map((_, i) => (
              <View
                key={i}
                style={[
                  styles.dot,
                  i === activeIndex
                    ? [styles.activeDot, { backgroundColor: activeCategoryColor }]
                    : styles.inactiveDot,
                ]}
              />
            ))}
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 12,
    paddingHorizontal: 12,
  },
  card: {
    borderRadius: 16,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#F1F5F9',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  dotsContainer: {
    position: 'absolute',
    bottom: 10,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    borderRadius: 999,
  },
  activeDot: {
    width: 7.5,
    height: 7.5,
    backgroundColor: '#E11D48', // Vibrant Red matching user's design
  },
  inactiveDot: {
    width: 6,
    height: 6,
    backgroundColor: 'rgba(20, 20, 20, 0.75)', // Dark charcoal circle matching user's design
  },
});
