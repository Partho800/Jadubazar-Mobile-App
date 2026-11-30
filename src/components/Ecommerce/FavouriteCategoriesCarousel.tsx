import React, { useMemo } from 'react';
import {
  View,
  ScrollView,
  TouchableOpacity,
  Image,
  useWindowDimensions,
  StyleSheet,
} from 'react-native';
import { rootNavigate } from '../../navigation/navigationRef';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { useCategory } from '../../context/CategoryContext';
import { AppText as Text } from '../common/AppText';
import { resolveImageUrl } from '../../api/config';

export interface FavouriteCategoryItem {
  id: string;
  name: string;
  nameBn?: string;
  imageUrl: string;
  slug?: string;
}

interface FavouriteCategoriesCarouselProps {
  categories?: any[];
  fallbackCategories?: FavouriteCategoryItem[];
  targetVertical?: string;
  title?: string;
  onCategoryPress?: (category: FavouriteCategoryItem) => void;
}

// Real Ecommerce Category Catalog from API matching user's catalog
const REAL_API_CATEGORIES: FavouriteCategoryItem[] = [
  {
    id: 'mens-fashion',
    name: "Men's Fashion",
    nameBn: 'পুরুষদের ফ্যাশন',
    imageUrl: 'https://images.unsplash.com/photo-1617137984095-74e4e5e3613f?auto=format&fit=crop&w=300&q=80',
    slug: 'mens-fashion',
  },
  {
    id: 'shoes-footwear',
    name: 'Shoes & Footwear',
    nameBn: 'জুতো ও ফুটওয়্যার',
    imageUrl: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=300&q=80',
    slug: 'shoes-footwear',
  },
  {
    id: 'watches-bags',
    name: 'Watches & Bags',
    nameBn: 'ঘড়ি ও ব্যাগ',
    imageUrl: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=300&q=80',
    slug: 'watches-bags',
  },
  {
    id: 'womens-fashion',
    name: "Women's Fashion",
    nameBn: 'নারীদের ফ্যাশন',
    imageUrl: 'https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?auto=format&fit=crop&w=300&q=80',
    slug: 'womens-fashion',
  },
  {
    id: 'beauty-care',
    name: 'Beauty & Care',
    nameBn: 'বিউটি ও কেয়ার',
    imageUrl: 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=300&q=80',
    slug: 'beauty-care',
  },
  {
    id: 'tech-gadgets',
    name: 'Tech & Gadgets',
    nameBn: 'টেক ও গ্যাজেটস',
    imageUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=300&q=80',
    slug: 'tech-gadgets',
  },
  {
    id: 'flash-deals',
    name: 'Flash Deals',
    nameBn: 'ফ্ল্যাশ ডিল',
    imageUrl: 'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?auto=format&fit=crop&w=300&q=80',
    slug: 'flash-deals',
  },
  {
    id: 'home-decor',
    name: 'Home & Decor',
    nameBn: 'হোম ও ডেকর',
    imageUrl: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=300&q=80',
    slug: 'home-decor',
  },
];

export const FavouriteCategoriesCarousel: React.FC<FavouriteCategoriesCarouselProps> = ({
  categories,
  fallbackCategories = REAL_API_CATEGORIES,
  targetVertical = 'ecommerce',
  title,
  onCategoryPress,
}) => {
  const { isDarkMode } = useTheme();
  const { isBangla } = useLanguage();
  const { width } = useWindowDimensions();
  const { setActiveCategory, setActiveSubCategory } = useCategory();

  // Load real categories from API (no demo groceries)
  const displayCategories = useMemo<FavouriteCategoryItem[]>(() => {
    if (categories && Array.isArray(categories) && categories.length > 0) {
      const list = categories.map((cat, index) => {
        const id = String(cat.id || cat._id || `cat-${index}`);
        const name = cat.name || cat.title || cat.categoryName || '';
        const nameBn = cat.nameBn || cat.titleBn || name;
        const rawImg =
          cat.imageUrl ||
          cat.image ||
          cat.thumbnail ||
          cat.icon ||
          (Array.isArray(cat.products) && cat.products[0]?.image) ||
          '';
        const imageUrl =
          resolveImageUrl(rawImg) ||
          fallbackCategories[index % fallbackCategories.length].imageUrl;

        return {
          id,
          name,
          nameBn,
          imageUrl,
          slug: cat.slug || id,
        };
      }).filter((c) => Boolean(c.name));

      if (list.length > 0) return list;
    }

    return fallbackCategories;
  }, [categories, fallbackCategories]);

  // Split into 2 separate rows so each line scrolls completely independently
  const { row1Items, row2Items } = useMemo(() => {
    const r1: FavouriteCategoryItem[] = [];
    const r2: FavouriteCategoryItem[] = [];

    displayCategories.forEach((cat, idx) => {
      if (idx % 2 === 0) {
        r1.push(cat);
      } else {
        r2.push(cat);
      }
    });

    return { row1Items: r1, row2Items: r2 };
  }, [displayCategories]);

  // Calculate card width so that exactly 2 full cards are visible, and the 3rd card peeks out (2.5 cards visible)
  const cardWidth = useMemo(() => {
    // 2.38 divisor gives 2 full cards + 35-50px peek of the 3rd card on all mobile screens
    const computed = (width - 32) / 2.38;
    return Math.min(Math.round(computed), 210);
  }, [width]);

  const handleCardPress = (cat: FavouriteCategoryItem) => {
    if (onCategoryPress) {
      onCategoryPress(cat);
      return;
    }
    setActiveCategory(targetVertical);
    setActiveSubCategory(cat.name);
    try {
      rootNavigate('CategoriesTab');
    } catch (e) {
      console.log('Navigation error:', e);
    }
  };

  const renderCard = (item: FavouriteCategoryItem, keyPrefix: string) => (
    <TouchableOpacity
      key={`${keyPrefix}-${item.id}`}
      activeOpacity={0.8}
      onPress={() => handleCardPress(item)}
      style={[
        styles.card,
        {
          width: cardWidth,
          backgroundColor: isDarkMode ? '#1E293B' : '#FFFFFF',
          borderColor: isDarkMode ? '#334155' : '#FFFFFF',
        },
      ]}
    >
      <View style={styles.imageContainer}>
        <Image
          source={{ uri: item.imageUrl }}
          style={styles.cardImage}
          resizeMode="cover"
        />
      </View>
      <View style={styles.textContainer}>
        <Text
          numberOfLines={2}
          style={[
            styles.cardTitle,
            { color: isDarkMode ? '#F8FAFC' : '#0F172A' },
          ]}
        >
          {isBangla && item.nameBn ? item.nameBn : item.name}
        </Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <View
      style={[
        styles.sectionContainer,
        {
          backgroundColor: isDarkMode ? '#132638' : '#E4F8FF',
        },
      ]}
    >
      {/* 1. Centered Header matching image */}
      <View style={styles.headerContainer}>
        <Text
          style={[
            styles.headerTitle,
            { color: isDarkMode ? '#F8FAFC' : '#0F172A' },
          ]}
        >
          {title || (isBangla ? 'জনপ্রিয় ক্যাটাগরি' : 'FAVOURITE CATEGORIES')}
        </Text>
      </View>

      {/* Unified 2-Row Horizontal Carousel (Scrolling left/right moves both rows together) */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        contentContainerStyle={styles.unifiedScrollContent}
      >
        <View style={styles.rowsWrapper}>
          <View style={styles.rowContainer}>
            {row1Items.map((item) => renderCard(item, 'r1'))}
          </View>
          <View style={styles.rowContainer}>
            {row2Items.map((item) => renderCard(item, 'r2'))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  sectionContainer: {
    width: '100%',
    paddingTop: 16,
    paddingBottom: 16,
    marginTop: 4,
    marginBottom: 16,
  },
  headerContainer: {
    paddingHorizontal: 16,
    marginBottom: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.6,
    textAlign: 'center',
    textTransform: 'uppercase',
  },
  unifiedScrollContent: {
    paddingLeft: 14,
    paddingRight: 16,
  },
  rowsWrapper: {
    gap: 10,
  },
  rowContainer: {
    flexDirection: 'row',
    gap: 10,
  },
  card: {
    height: 62,
    borderRadius: 8, // Reduced radius as requested ("redeus komaw ar aktu")
    borderWidth: 1,
    borderColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1.5 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1.5,
  },
  imageContainer: {
    width: 48,
    height: 48,
    borderRadius: 6, // Matching reduced radius for image
    overflow: 'hidden',
    backgroundColor: '#F1F5F9',
  },
  cardImage: {
    width: 48,
    height: 48,
  },
  textContainer: {
    flex: 1,
    paddingLeft: 8,
    paddingRight: 2,
    justifyContent: 'center',
  },
  cardTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    lineHeight: 16,
  },
});
