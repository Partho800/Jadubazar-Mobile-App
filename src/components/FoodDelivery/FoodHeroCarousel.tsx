import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  View,
  ScrollView,
  Image,
  useWindowDimensions,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { apiRequest } from '../../api/client';
import { API_ENDPOINTS } from '../../api/endpoints';
import { resolveImageUrl } from '../../api/config';

interface HeroImageApiResponse {
  success?: boolean;
  vertical?: string;
  enabled?: boolean;
  active?: boolean;
  image?: string | null;
  images?: string[];
}

interface FoodHeroCarouselProps {
  heroData?: any;
}

export const FoodHeroCarousel: React.FC<FoodHeroCarouselProps> = ({ heroData }) => {
  const { width } = useWindowDimensions();
  const [activeIndex, setActiveIndex] = useState(0);
  const [heroApiData, setHeroApiData] = useState<HeroImageApiResponse | null>(null);
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});
  const scrollRef = useRef<any>(null);
  const autoScrollTimer = useRef<any>(null);

  useEffect(() => {
    let isMounted = true;
    apiRequest<HeroImageApiResponse>(API_ENDPOINTS.MOBILE.HERO_IMAGE('food'), {
      method: 'GET',
    })
      .then((res) => {
        if (isMounted && res?.success) {
          setHeroApiData(res);
        }
      })
      .catch(() => {});
    return () => {
      isMounted = false;
    };
  }, []);

  // Responsive width and height for image carousel
  const bannerWidth = Math.min(width - 24, 1200);
  const bannerHeight = width >= 768 ? 320 : width >= 480 ? 220 : 175;

  // Extract strictly the Food Hero Section's image(s) from dedicated mobile hero-image API, with fallback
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
      const uniqueApi = Array.from(new Set(apiList.filter((u) => u.trim().length > 0 && !failedUrls[u])));
      if (uniqueApi.length > 0) {
        return uniqueApi;
      }
    }

    const list: string[] = [];
    const hero = heroData;

    if (hero) {
      if (Array.isArray(hero.images)) {
        hero.images.forEach((img: any) => {
          const url = typeof img === 'string' ? img : img?.url || img?.image || img?.imageUrl || img?.bgImage;
          if (url) list.push(resolveImageUrl(url));
        });
      }
      const heroImg = hero.bgImage || hero.image || hero.imageUrl;
      if (heroImg && typeof heroImg === 'string') {
        list.push(resolveImageUrl(heroImg));
      }
    }

    return Array.from(new Set(list.filter((u) => typeof u === 'string' && u.trim().length > 0 && !failedUrls[u])));
  }, [heroApiData, heroData, failedUrls]);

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

  // Auto-slide carousel every 3.5 seconds if multiple images exist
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

  if (images.length === 0) {
    return null;
  }

  return (
    <View className="w-full items-center my-3 px-3">
      <View
        style={{ width: bannerWidth, height: bannerHeight }}
        className="rounded-2xl overflow-hidden relative shadow-md bg-slate-100 dark:bg-slate-900"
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
            <View
              key={`${imgUri}-${idx}`}
              style={{ width: bannerWidth, height: bannerHeight }}
              className="overflow-hidden"
            >
              <Image
                source={{ uri: imgUri }}
                style={{ width: bannerWidth, height: bannerHeight }}
                resizeMode="cover"
                onError={() => {
                  setFailedUrls((prev) => (prev[imgUri] ? prev : { ...prev, [imgUri]: true }));
                }}
              />
            </View>
          ))}
        </ScrollView>

        {/* Carousel Pagination Dots (Only shown if multiple images) */}
        {images.length > 1 && (
          <View
            pointerEvents="none"
            className="absolute bottom-2.5 left-0 right-0 flex-row justify-center items-center gap-1.5"
          >
            {images.map((_, i) => (
              <View
                key={i}
                style={{
                  width: i === activeIndex ? 18 : 6,
                  height: 6,
                  borderRadius: 3,
                  backgroundColor: i === activeIndex ? '#FFFFFF' : 'rgba(255, 255, 255, 0.5)',
                }}
              />
            ))}
          </View>
        )}
      </View>
    </View>
  );
};
