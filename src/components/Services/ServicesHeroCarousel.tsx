import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  View,
  ScrollView,
  Image,
  useWindowDimensions,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { resolveImageUrl } from '../../api/config';

interface ServicesHeroCarouselProps {
  bannerData?: any;
}

export const ServicesHeroCarousel: React.FC<ServicesHeroCarouselProps> = ({ bannerData }) => {
  const { width } = useWindowDimensions();
  const [activeIndex, setActiveIndex] = useState(0);
  const scrollRef = useRef<ScrollView>(null);
  const autoScrollTimer = useRef<any>(null);

  const bannerWidth = Math.min(width - 24, 1200);
  const bannerHeight = width >= 768 ? 320 : width >= 480 ? 220 : 175;

  // Extract strictly the Services Hero Section's image(s) from live API response
  const images = useMemo(() => {
    const list: string[] = [];
    const banner = bannerData;

    if (banner) {
      if (Array.isArray(banner.images)) {
        banner.images.forEach((img: any) => {
          const url = typeof img === 'string' ? img : img?.url || img?.image || img?.imageUrl || img?.bgImage;
          if (url) {
            list.push(resolveImageUrl(url));
          }
        });
      }
      const rawImg = banner.bgImage || banner.image || banner.imageUrl;
      if (rawImg && typeof rawImg === 'string' && rawImg.trim().length > 0) {
        list.push(resolveImageUrl(rawImg));
      }
    }

    return Array.from(new Set(list.filter((u) => typeof u === 'string' && u.trim().length > 0)));
  }, [bannerData]);

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const contentOffsetX = event.nativeEvent.contentOffset.x;
    const index = Math.round(contentOffsetX / bannerWidth);
    if (index >= 0 && index < images.length && index !== activeIndex) {
      setActiveIndex(index);
    }
  };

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
              />
            </View>
          ))}
        </ScrollView>

        {/* Carousel Pagination Dots */}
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
