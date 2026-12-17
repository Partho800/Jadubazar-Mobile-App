import React, { useState } from 'react';
import {
  View,
  TouchableOpacity,
  Image,
  Linking,
  useWindowDimensions,
  StyleSheet,
} from 'react-native';
import { useCategory } from '../../context/CategoryContext';
import { rootNavigate } from '../../navigation/navigationRef';
import { MobileSectionBanner } from '../../hooks/useVerticalSectionBanners';

interface SectionTopBannerProps {
  banner: MobileSectionBanner | null;
  vertical?: 'ecommerce' | 'grocery' | 'food' | 'pharmacy' | 'services';
  fallbackSubCategory?: string;
}

export const SectionTopBanner: React.FC<SectionTopBannerProps> = ({
  banner,
  vertical = 'ecommerce',
  fallbackSubCategory,
}) => {
  const { width } = useWindowDimensions();
  const { setActiveCategory, setActiveSubCategory } = useCategory();
  const [hasError, setHasError] = useState(false);

  if (!banner?.image || hasError) {
    return null;
  }

  const bannerWidth = Math.min(width - 24, 1200);
  const bannerHeight = width >= 768 ? 170 : 120;

  const handlePress = () => {
    const link = banner.link?.trim();

    if (!link) {
      if (fallbackSubCategory) {
        setActiveCategory(vertical);
        setActiveSubCategory(fallbackSubCategory);
        rootNavigate('CategoriesTab');
      }
      return;
    }

    if (link.startsWith('http://') || link.startsWith('https://')) {
      Linking.openURL(link).catch(() => {});
      return;
    }

    const lower = link.toLowerCase();
    if (lower.includes('/offers')) {
      rootNavigate('OffersTab');
      return;
    }

    const queryIndex = link.indexOf('?');
    if (queryIndex !== -1) {
      const params = new URLSearchParams(link.slice(queryIndex + 1));
      const mode = params.get('mode')?.toLowerCase();
      const cat = params.get('category');

      const targetVertical =
        mode === 'grocery' || mode === 'food' || mode === 'pharmacy' || mode === 'services'
          ? mode
          : mode === 'ecommerce' || mode === 'retail'
          ? 'ecommerce'
          : vertical;

      setActiveCategory(targetVertical);
      if (cat) {
        setActiveSubCategory(cat);
        rootNavigate('CategoriesTab');
        return;
      }
      rootNavigate('HomeTab');
      return;
    }

    if (lower.includes('grocery')) {
      setActiveCategory('grocery');
      rootNavigate('HomeTab');
      return;
    }
    if (lower.includes('food')) {
      setActiveCategory('food');
      rootNavigate('HomeTab');
      return;
    }
    if (lower.includes('pharmacy')) {
      setActiveCategory('pharmacy');
      rootNavigate('HomeTab');
      return;
    }
    if (lower.includes('services')) {
      setActiveCategory('services');
      rootNavigate('HomeTab');
      return;
    }
    if (lower.includes('e-commerce')) {
      setActiveCategory('ecommerce');
      rootNavigate('HomeTab');
      return;
    }

    if (fallbackSubCategory) {
      setActiveCategory(vertical);
      setActiveSubCategory(fallbackSubCategory);
      rootNavigate('CategoriesTab');
    }
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity
        activeOpacity={banner.link || fallbackSubCategory ? 0.9 : 1}
        onPress={handlePress}
        style={[styles.card, { width: bannerWidth, height: bannerHeight }]}
      >
        <Image
          source={{ uri: banner.image }}
          style={{ width: bannerWidth, height: bannerHeight }}
          resizeMode="cover"
          onError={() => setHasError(true)}
        />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    alignItems: 'center',
    marginTop: 6,
    marginBottom: 8,
    paddingHorizontal: 12,
  },
  card: {
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: '#F1F5F9',
  },
});
