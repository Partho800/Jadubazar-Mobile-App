import React, { useState, useMemo } from 'react';
import {
  View,
  TouchableOpacity,
  ScrollView,
  Image,
  useWindowDimensions,
  StyleSheet,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { useProduct } from '../../context/ProductContext';
import { useCategory } from '../../context/CategoryContext';
import { AppText as Text } from '../common/AppText';
import { useCartQuantities } from '../../hooks/useCartQuantities';
import { CardCartStepper } from '../common/CardCartStepper';
import { useFlyToCart } from '../../context/FlyToCartContext';
import { isProductOutOfStock } from '../../utils/stock';
import { extractProductVariants, ProductVariantOption } from '../../utils/productVariants';
import { openVariantPicker } from '../common/VariantPickerModal';
import { cartStore } from '../../store/cartStore';
import { mapRetailProduct } from '../../api/services/retail.service';
import { rootNavigate } from '../../navigation/navigationRef';

export interface DealCarouselProduct {
  id: string;
  name: string;
  badges?: string[];
  discountAmount?: string;
  unit: string;
  originalPrice?: string;
  salePrice: string;
  salePriceNumber: number;
  image: string;
  brand?: string;
}

interface ProductDealCarouselProps {
  title?: string;
  titleBn?: string;
  items?: any[];
  defaultProducts?: any[];
  seeAllSubCategory?: string;
  targetVertical?: string;
  showDiscountRibbon?: boolean;
  badgePattern?: string[];
  containerBgColor?: string;
  containerGradientColors?: readonly [string, string, ...string[]];
  titleColor?: string;
  hideHeader?: boolean;
}

// Fishtail Swallowtail Ribbon Badge matching exact design
const SwallowtailRibbon: React.FC<{ amount: string; color?: string }> = ({ amount, color }) => {
  const width = 34;
  const height = 40;
  const notch = 7;
  const path = `M 0 0 H ${width} V ${height} L ${width / 2} ${height - notch} L 0 ${height} Z`;

  return (
    <View style={styles.ribbonContainer} pointerEvents="none">
      <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <Path d={path} fill={color || '#2563EB'} />
      </Svg>
      <View style={[styles.ribbonTextContainer, { bottom: notch }]}>
        <Text numberOfLines={1} style={styles.ribbonAmountText}>
          {amount}
        </Text>
        <Text numberOfLines={1} style={styles.ribbonOffText}>
          OFF
        </Text>
      </View>
    </View>
  );
};

export const ProductDealCarousel: React.FC<ProductDealCarouselProps> = ({
  title = '',
  titleBn,
  items,
  defaultProducts,
  seeAllSubCategory,
  targetVertical = 'ecommerce',
  showDiscountRibbon = true,
  badgePattern,
  containerBgColor,
  containerGradientColors,
  titleColor,
  hideHeader = false,
}) => {
  const { isDarkMode } = useTheme();
  const { isBangla } = useLanguage();
  const { openProductDetails, closeProductDetails } = useProduct();
  const { setActiveCategory, setActiveSubCategory } = useCategory();
  const { getQty, decrement } = useCartQuantities();
  const { triggerFlyToCart } = useFlyToCart();
  const { width } = useWindowDimensions();

  const [addedId, setAddedId] = useState<string | null>(null);
  const accentColor =
    targetVertical === 'grocery'
      ? '#059669'
      : targetVertical === 'pharmacy'
      ? '#009689'
      : '#2563EB';

  const cardWidth = useMemo(() => {
    const computed = (width - 32) / 2.75;
    return Math.min(Math.round(computed), 145);
  }, [width]);

  const displayProducts = useMemo<DealCarouselProduct[]>(() => {
    let rawList: any[] = [];
    if (items && Array.isArray(items) && items.length > 0) {
      rawList = items;
    } else if (defaultProducts && Array.isArray(defaultProducts) && defaultProducts.length > 0) {
      if (defaultProducts[0]?.salePrice !== undefined) {
        return defaultProducts;
      }
      rawList = defaultProducts;
    }

    if (rawList.length > 0) {
      return rawList.map((prod, idx) => {
        const norm = mapRetailProduct(prod);
        const priceNum =
          typeof norm.salesPrice === 'number'
            ? norm.salesPrice
            : parseInt(String(norm.price || '0').replace(/[^0-9]/g, '')) || 0;
        const parsedOld = parseInt(String(norm.oldPrice || '0').replace(/[^0-9]/g, '')) || 0;
        const oldPriceNum =
          parsedOld > priceNum
            ? parsedOld
            : priceNum > 500
            ? Math.round(priceNum * 1.15)
            : priceNum > 100
            ? priceNum + 50
            : priceNum + 15;
        const diff = oldPriceNum > priceNum ? oldPriceNum - priceNum : 15;

        let badgesList: string[] = [];
        if (badgePattern && badgePattern.length > 0) {
          const patternBadge = badgePattern[idx % badgePattern.length];
          if (patternBadge && patternBadge.trim()) {
            badgesList.push(patternBadge.trim());
          }
        } else if (norm.discountBadge) {
          badgesList.push(norm.discountBadge);
        } else if (idx === 0) {
          badgesList.push('Most Picked');
        }

        const fallbackItem =
          defaultProducts && defaultProducts.length > 0
            ? defaultProducts[idx % defaultProducts.length]
            : null;
        const fallbackImg = fallbackItem?.image || fallbackItem?.imageUrl || '';

        const resolvedName =
          isBangla && norm.titleBn
            ? norm.titleBn
            : norm.title !== 'Product'
            ? norm.title
            : prod?.defaultTitle || norm.title;

        return {
          id: String(norm.id || `prod-${idx}`),
          name: resolvedName,
          badges: badgesList,
          discountAmount: `৳${diff.toLocaleString()}`,
          unit: norm.weight || prod?.specBadge || 'Per Piece',
          originalPrice: `৳${oldPriceNum.toLocaleString()}`,
          salePrice: `৳${priceNum.toLocaleString()}`,
          salePriceNumber: priceNum,
          image: norm.imageUrl || fallbackImg,
          brand: norm.brand,
          variants: extractProductVariants({ ...prod, ...norm }),
        };
      });
    }

    return defaultProducts || [];
  }, [items, defaultProducts, isBangla, badgePattern]);

  const handleAddToCart = (e: any, prod: DealCarouselProduct & { variants?: ProductVariantOption[] }) => {
    e.stopPropagation();
    const variants = prod.variants || [];
    if (variants.length > 1 && getQty(prod.id) === 0) {
      openVariantPicker({
        product: prod,
        title: prod.name,
        basePrice: prod.salePriceNumber || 0,
        imageUrl: prod.image,
        accentColor,
        variants,
        onConfirm: (selected) => {
          cartStore.addItem({
            id: prod.id,
            name: `${prod.name} (${selected.label})`,
            price: selected.price ?? (prod.salePriceNumber || 0),
            image: prod.image,
            category: targetVertical,
            selectedSize: selected.size,
            selectedColor: selected.color,
          });
        },
      });
      return;
    }

    const pageX = e?.nativeEvent?.pageX || 100;
    const pageY = e?.nativeEvent?.pageY || 200;
    triggerFlyToCart({
      startX: pageX - 18,
      startY: pageY - 18,
      imageUrl: prod.image,
      onComplete: () => {
        cartStore.addItem({
          id: prod.id,
          name: prod.name,
          price: prod.salePriceNumber || 0,
          image: prod.image,
          category: targetVertical,
        });
      },
    });
    setAddedId(prod.id);
    setTimeout(() => {
      setAddedId(null);
    }, 1200);
  };

  const handleCardPress = (prod: DealCarouselProduct & { variants?: ProductVariantOption[] }) => {
    openProductDetails({
      id: prod.id,
      title: prod.name,
      brand: prod.brand,
      price: prod.salePrice,
      oldPrice: prod.originalPrice,
      imageUrl: prod.image,
      weight: prod.unit,
      variants: prod.variants as any,
      discountBadge: prod.badges?.[0],
    });
  };

  const handleViewAll = () => {
    closeProductDetails();
    setActiveCategory(targetVertical);
    setActiveSubCategory(seeAllSubCategory || null);
    try {
      rootNavigate('CategoriesTab', { onlyProducts: true });
    } catch (e) {}
  };

  const getBadgeStyle = (b: string) => {
    const text = b.toUpperCase();
    if (text === 'B1G1' || text.includes('HOT')) {
      return { backgroundColor: accentColor };
    }
    if (text === 'NEW') {
      return { backgroundColor: '#16A34A' }; // Green
    }
    if (text.includes('TOP') || text.includes('SELLER')) {
      return { backgroundColor: '#0F766E' }; // Teal / Dark Green
    }
    if (
      text.includes('BUY & SAVE') ||
      text.includes('B2G1') ||
      text.includes('SAVE')
    ) {
      return { backgroundColor: '#7C3AED' }; // Purple (matches Buy & Save and B2G1)
    }
    return { backgroundColor: '#F97316' }; // Orange (Most Picked)
  };

  const innerContent = (
    <>
      {/* 1. Header Row */}
      {!hideHeader ? (
        <View style={styles.headerRow}>
          <Text
            style={[
              styles.headerTitle,
              {
                color: titleColor
                  ? titleColor
                  : containerBgColor
                  ? '#FFFFFF'
                  : isDarkMode
                  ? '#F8FAFC'
                  : '#111827',
              },
            ]}
          >
            {isBangla && titleBn ? titleBn : title}
          </Text>

          <TouchableOpacity
            activeOpacity={0.7}
            onPress={handleViewAll}
            style={styles.viewAllBtn}
          >
            <Text
              style={[
                styles.viewAllText,
                {
                  color: containerBgColor
                    ? '#99F6E4'
                    : isDarkMode
                    ? '#94A3B8'
                    : '#64748B',
                },
              ]}
            >
              {isBangla ? 'সব দেখুন' : 'See all'}
            </Text>
            <Ionicons
              name="chevron-forward"
              size={14}
              color={
                containerBgColor
                  ? '#99F6E4'
                  : isDarkMode
                  ? '#94A3B8'
                  : '#64748B'
              }
            />
          </TouchableOpacity>
        </View>
      ) : null}

      {/* 2. Horizontal Scroll of Cards */}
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
              {/* Full-Width Image at top (Zero space on top, left & right, radius on top corners) */}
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

                  {/* Swallowtail Ribbon Discount Badge (Top Left of image) */}
                  {(showDiscountRibbon ?? true) && prod.discountAmount ? (
                    <SwallowtailRibbon amount={prod.discountAmount} color={accentColor} />
                  ) : null}

                  {/* Top-Right Badges (e.g. B1G1, New, Most Picked, Top Seller) */}
                  {prod.badges && prod.badges.length > 0 ? (
                    <View style={styles.badgeColumn}>
                      {prod.badges.map((badge, bIdx) => (
                        <View
                          key={bIdx}
                          style={[styles.badgeContainer, getBadgeStyle(badge)]}
                        >
                          <Text style={styles.badgeText}>{badge}</Text>
                        </View>
                      ))}
                    </View>
                  ) : null}
                </View>

                {/* Floating Circular Add Button (+) / Cart Stepper (- qty +) */}
                <CardCartStepper
                  quantity={getQty(prod.id)}
                  accentColor={accentColor}
                  onAdd={(e) => handleAddToCart(e, prod)}
                  onDecrement={() => decrement(prod.id)}
                  outOfStock={isProductOutOfStock(prod)}
                  isBangla={isBangla}
                  style={{ position: 'absolute', bottom: -8, right: 8 }}
                />
              </View>

              {/* Card Content Body */}
              <View style={styles.cardBody}>
                {/* Product Title (2 Lines) */}
                <Text
                  numberOfLines={2}
                  style={[
                    styles.productTitle,
                    { color: isDarkMode ? '#F8FAFC' : '#111827' },
                  ]}
                >
                  {prod.name}
                </Text>

                {/* Price Row: Old price on left, bold sale price on right */}
                <View style={styles.priceRow}>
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
                  <Text style={[styles.salePriceText, { color: accentColor }]}>{prod.salePrice}</Text>
                </View>
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </>
  );

  if (containerGradientColors && containerGradientColors.length >= 2) {
    return (
      <LinearGradient
        colors={containerGradientColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={[styles.sectionContainer, { paddingTop: 18, paddingBottom: 18 }]}
      >
        {innerContent}
      </LinearGradient>
    );
  }

  return (
    <View
      style={[
        styles.sectionContainer,
        containerBgColor
          ? {
              backgroundColor: containerBgColor,
              paddingTop: 16,
              paddingBottom: 16,
            }
          : null,
      ]}
    >
      {innerContent}
    </View>
  );
};

const styles = StyleSheet.create({
  sectionContainer: {
    width: '100%',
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
    fontSize: 15,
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
    paddingBottom: 4,
  },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 0,
    paddingTop: 0,
    paddingBottom: 6,
    overflow: 'hidden',
    justifyContent: 'space-between',
    minHeight: 205,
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
  ribbonContainer: {
    position: 'absolute',
    top: 0,
    left: 8,
    width: 34,
    height: 40,
    zIndex: 15,
  },
  ribbonTextContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 3,
  },
  ribbonAmountText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontWeight: '900',
    textAlign: 'center',
    lineHeight: 12,
  },
  ribbonOffText: {
    color: '#FFFFFF',
    fontSize: 7.5,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: 0.4,
  },
  badgeColumn: {
    position: 'absolute',
    top: 8,
    right: 8,
    gap: 4,
    alignItems: 'flex-end',
    zIndex: 10,
  },
  badgeContainer: {
    borderRadius: 4,
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '700',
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
    paddingTop: 10,
    paddingBottom: 2,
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
    fontSize: 11.5,
    fontWeight: '600',
    lineHeight: 14,
    textAlign: 'center',
    marginBottom: 4,
    minHeight: 28,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    gap: 6,
  },
  oldPriceText: {
    fontSize: 11.5,
    textDecorationLine: 'line-through',
    fontWeight: '500',
  },
  salePriceText: {
    color: '#DC2626',
    fontSize: 14.5,
    fontWeight: '800',
  },
});
