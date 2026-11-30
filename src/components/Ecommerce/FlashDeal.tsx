import React, { useState, useMemo } from 'react';
import {
  View,
  TouchableOpacity,
  ScrollView,
  Image,
  useWindowDimensions,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { useProduct } from '../../context/ProductContext';
import { useCategory } from '../../context/CategoryContext';
import { AppText as Text } from '../common/AppText';
import { cartStore } from '../../store/cartStore';
import { mapRetailProduct } from '../../api/services/retail.service';
import { rootNavigate } from '../../navigation/navigationRef';

import { ecommerceData } from '../../data/productsData';

export interface DealProduct {
  id: string;
  name: string;
  badge?: string;
  unit: string;
  originalPrice?: string;
  salePrice: string;
  salePriceNumber: number;
  image: string;
  brand?: string;
}

interface FlashDealProps {
  items?: any[];
  fallbackItems?: any[];
  targetVertical?: string;
  title?: string;
  countdown?: {
    days?: number;
    hours?: number;
    minutes?: number;
    seconds?: number;
    endsAt?: string;
  };
}

// Real Ecommerce Products from Catalog matching our store catalog
const DEFAULT_PRODUCTS: DealProduct[] = (ecommerceData?.bestSellers || []).map((item: any, idx: number) => ({
  id: String(item.id || `rec-${idx}`),
  name: item.title,
  badge: item.discountBadge || (idx < 2 ? 'Most Picked' : 'Hot Deal'),
  unit: item.weight || '1 Piece',
  originalPrice: item.oldPrice ? `৳${item.oldPrice}` : '',
  salePrice: `৳${item.price}`,
  salePriceNumber: typeof item.price === 'number' ? item.price : parseInt(String(item.price).replace(/[^0-9]/g, '')) || 0,
  image: item.imageUrl,
  brand: item.brand,
}));

export const FlashDeal: React.FC<FlashDealProps> = ({
  items,
  fallbackItems,
  targetVertical = 'ecommerce',
  title,
}) => {
  const { isDarkMode } = useTheme();
  const { isBangla } = useLanguage();
  const { openProductDetails } = useProduct();
  const { setActiveCategory } = useCategory();
  const { width } = useWindowDimensions();

  const [addedId, setAddedId] = useState<string | null>(null);
  const accentColor =
    targetVertical === 'grocery'
      ? '#059669'
      : targetVertical === 'pharmacy'
      ? '#009689'
      : '#DC2626';

  // Card width calculated so ~2.8 to 3 cards are visible with peek on the right edge
  const cardWidth = useMemo(() => {
    const computed = (width - 32) / 2.75;
    return Math.min(Math.round(computed), 145);
  }, [width]);

  // Combine live API items with vertical-appropriate fallbacks
  const displayProducts = useMemo<DealProduct[]>(() => {
    const sourceItems =
      items && Array.isArray(items) && items.length > 0
        ? items
        : fallbackItems && Array.isArray(fallbackItems) && fallbackItems.length > 0
        ? fallbackItems
        : null;

    if (sourceItems) {
      return sourceItems.map((prod, idx) => {
        const norm = mapRetailProduct(prod);
        const priceNum =
          typeof norm.salesPrice === 'number'
            ? norm.salesPrice
            : parseInt(String(norm.price || '0').replace(/[^0-9]/g, '')) || 0;
        const fallbackImg =
          fallbackItems?.[idx % (fallbackItems?.length || 1)]?.imageUrl ||
          DEFAULT_PRODUCTS[idx % DEFAULT_PRODUCTS.length].image;
        return {
          id: String(norm.id || `flash-${idx}`),
          name:
            isBangla && norm.titleBn
              ? norm.titleBn
              : norm.title !== 'Product'
              ? norm.title
              : prod?.defaultTitle || norm.title,
          badge: norm.discountBadge || (idx < 2 ? 'Most Picked' : 'Hot Deal'),
          unit: norm.weight || prod?.specBadge || 'Per Piece',
          originalPrice: norm.oldPrice && norm.oldPrice !== norm.price ? norm.oldPrice : '',
          salePrice: norm.price || `৳${priceNum}`,
          salePriceNumber: priceNum,
          image: norm.imageUrl || fallbackImg,
          brand: norm.brand,
        };
      });
    }
    return DEFAULT_PRODUCTS;
  }, [items, fallbackItems, isBangla]);

  const handleAddToCart = (e: any, prod: DealProduct) => {
    e.stopPropagation();
    cartStore.addItem({
      id: prod.id,
      name: prod.name,
      price: prod.salePriceNumber || 0,
      image: prod.image,
    });
    setAddedId(prod.id);
    setTimeout(() => {
      setAddedId(null);
    }, 1200);
  };

  const handleCardPress = (prod: DealProduct) => {
    openProductDetails({
      id: prod.id,
      title: prod.name,
      brand: prod.brand,
      price: prod.salePrice,
      oldPrice: prod.originalPrice,
      imageUrl: prod.image,
      weight: prod.unit,
      discountBadge: prod.badge,
    });
  };

  const handleViewAll = () => {
    setActiveCategory(targetVertical);
    try {
      rootNavigate('OffersTab');
    } catch (e) {}
  };

  return (
    <View style={styles.sectionContainer}>
      {/* 1. Clean Header Row matching reference image */}
      <View style={styles.headerRow}>
        <Text
          style={[
            styles.headerTitle,
            { color: isDarkMode ? '#F8FAFC' : '#111827' },
          ]}
        >
          {title || 'Recommended for you'}
        </Text>

        <TouchableOpacity
          activeOpacity={0.7}
          onPress={handleViewAll}
          style={styles.viewAllBtn}
        >
          <Text
            style={[
              styles.viewAllText,
              { color: isDarkMode ? '#94A3B8' : '#64748B' },
            ]}
          >
            {isBangla ? 'সব দেখুন' : 'See all'}
          </Text>
          <Ionicons
            name="chevron-forward"
            size={14}
            color={isDarkMode ? '#94A3B8' : '#64748B'}
          />
        </TouchableOpacity>
      </View>

      {/* 2. Horizontal Scroll of Cards matching reference image */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        contentContainerStyle={styles.scrollContent}
      >
        {displayProducts.map((prod) => {
          const isAdded = addedId === prod.id;

          return (
            <TouchableOpacity
              key={prod.id}
              activeOpacity={0.9}
              onPress={() => handleCardPress(prod)}
              style={[
                styles.card,
                {
                  width: cardWidth,
                  backgroundColor: isDarkMode ? '#1E293B' : '#FFFFFF',
                  borderColor: isDarkMode ? '#334155' : '#E5E7EB',
                },
              ]}
            >
              {/* 1. Full-Width Image at top (Zero space on top, left & right, radius on top corners) */}
              <View style={styles.imageWrapper}>
                <View style={styles.imageContainer}>
                  {prod.image ? (
                    <Image
                      source={{ uri: prod.image }}
                      style={styles.productImage}
                      resizeMode="cover"
                    />
                  ) : (
                    <View style={styles.placeholderContainer}>
                      <Ionicons
                        name="cube-outline"
                        size={28}
                        color={isDarkMode ? '#64748B' : '#9CA3AF'}
                      />
                    </View>
                  )}

                  {/* Top-Right Badge: "Most Picked" directly overlaid on image */}
                  {prod.badge ? (
                    <View style={styles.badgeContainer}>
                      <Text style={styles.badgeText}>{prod.badge}</Text>
                    </View>
                  ) : null}
                </View>

                {/* Floating Circular Add Button (+) positioned at bottom-right of image */}
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={(e) => handleAddToCart(e, prod)}
                  hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                  style={[
                    styles.floatingAddBtn,
                    {
                      backgroundColor: isAdded ? '#10B981' : '#FFFFFF',
                      borderColor: isAdded ? '#10B981' : '#F3F4F6',
                    },
                  ]}
                >
                  <Ionicons
                    name={isAdded ? 'checkmark' : 'add'}
                    size={20}
                    color={isAdded ? '#FFFFFF' : accentColor}
                  />
                </TouchableOpacity>
              </View>

              {/* 2. Card Content Body */}
              <View style={styles.cardBody}>
                {/* Unit Text (e.g. "Per Piece" in italics) */}
                <Text
                  numberOfLines={1}
                  style={[
                    styles.unitText,
                    { color: isDarkMode ? '#94A3B8' : '#9CA3AF' },
                  ]}
                >
                  {prod.unit}
                </Text>

                {/* Product Title */}
                <Text
                  numberOfLines={2}
                  style={[
                    styles.productTitle,
                    { color: isDarkMode ? '#F8FAFC' : '#111827' },
                  ]}
                >
                  {prod.name}
                </Text>

                {/* Sale Price */}
                <View style={styles.priceRow}>
                  <Text style={[styles.salePriceText, { color: accentColor }]}>{prod.salePrice}</Text>
                  {prod.originalPrice ? (
                    <Text
                      style={[
                        styles.oldPriceText,
                        { color: isDarkMode ? '#64748B' : '#9CA3AF' },
                      ]}
                    >
                      {prod.originalPrice}
                    </Text>
                  ) : null}
                </View>
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  sectionContainer: {
    width: '100%',
    marginTop: 8,
    marginBottom: 20,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  viewAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingVertical: 2,
  },
  viewAllText: {
    fontSize: 12,
    fontWeight: '600',
  },
  scrollContent: {
    paddingLeft: 14,
    paddingRight: 16,
    gap: 10,
  },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 0,
    paddingTop: 0,
    paddingBottom: 8,
    overflow: 'hidden',
    justifyContent: 'space-between',
    minHeight: 250,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1.5 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1.5,
  },
  imageWrapper: {
    width: '100%',
    position: 'relative',
  },
  imageContainer: {
    width: '100%',
    height: 125,
    position: 'relative',
    borderTopLeftRadius: 13,
    borderTopRightRadius: 13,
    overflow: 'hidden',
    backgroundColor: '#F8FAFC',
  },
  productImage: {
    width: '100%',
    height: '100%',
    borderTopLeftRadius: 13,
    borderTopRightRadius: 13,
  },
  placeholderContainer: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
  },
  badgeContainer: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#F97316',
    borderRadius: 5,
    paddingHorizontal: 6,
    paddingVertical: 2,
    zIndex: 10,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontWeight: '700',
    letterSpacing: 0.1,
  },
  floatingAddBtn: {
    position: 'absolute',
    bottom: -13,
    right: 8,
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1.5 },
    shadowOpacity: 0.12,
    shadowRadius: 3,
    elevation: 3,
    zIndex: 20,
  },
  cardBody: {
    paddingHorizontal: 8,
    paddingTop: 14,
    paddingBottom: 4,
    flex: 1,
    justifyContent: 'space-between',
  },
  unitText: {
    fontSize: 11,
    fontStyle: 'italic',
    textAlign: 'center',
    marginBottom: 3,
  },
  productTitle: {
    fontSize: 12.5,
    fontWeight: '600',
    lineHeight: 16,
    textAlign: 'center',
    marginBottom: 6,
    minHeight: 32,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    gap: 4,
  },
  salePriceText: {
    color: '#DC2626',
    fontSize: 15,
    fontWeight: '800',
    textAlign: 'center',
  },
  oldPriceText: {
    fontSize: 11,
    textDecorationLine: 'line-through',
    fontWeight: '500',
  },
});
