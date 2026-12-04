import React, { useState } from 'react';
import { View, TouchableOpacity, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { useProduct } from '../../context/ProductContext';
import { useFlyToCart } from '../../context/FlyToCartContext';
import { cartStore } from '../../store/cartStore';
import { useWishlist } from '../../hooks/useWishlist';
import { useCartQuantities } from '../../hooks/useCartQuantities';
import { CardCartStepper } from '../common/CardCartStepper';
import { extractProductVariants } from '../../utils/productVariants';
import { openVariantPicker } from '../common/VariantPickerModal';
import { AppText as Text } from '../common/AppText';
import { formatAmount } from '../../utils/formatPrice';

export interface FoodCardItem {
  id: string;
  name: string;
  nameBn?: string;
  category?: string;
  price: number;
  originalPrice?: number;
  rating?: number;
  reviewsCount?: number;
  imageUrl: string;
  discountBadge?: string;
  isHot?: boolean;
  isOutOfStock?: boolean;
}

interface FoodEcommerceCardProps {
  item: FoodCardItem;
  onAddToCart?: (item: any) => void;
  cardWidth?: number;
}

const FOOD_ACCENT = '#FF6B00';

export const FoodEcommerceCard: React.FC<FoodEcommerceCardProps> = ({
  item,
  onAddToCart,
  cardWidth,
}) => {
  const { isDarkMode } = useTheme();
  const { isBangla } = useLanguage();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { openProductDetails } = useProduct();
  const { triggerFlyToCart } = useFlyToCart();
  const { getQty, decrement } = useCartQuantities();
  const qty = getQty(item.id);

  const isFaved = isWishlisted(item.id);
  const displayName = isBangla && item.nameBn ? item.nameBn : item.name;
  const hasDiscount = Boolean(item.originalPrice && item.originalPrice > item.price);

  const handleOpenDetails = () => {
    openProductDetails({
      id: item.id,
      title: displayName,
      price: `৳${formatAmount(item.price)}`,
      oldPrice: hasDiscount ? `৳${formatAmount(item.originalPrice)}` : undefined,
      imageUrl: item.imageUrl,
      category: 'Food delivery',
      rating: item.rating,
      reviewsCount: item.reviewsCount,
      discountBadge: item.discountBadge,
      status: item.isOutOfStock ? 'Stock Out' : 'In Stock',
    });
  };

  const handleAdd = (e: any) => {
    e?.stopPropagation?.();
    if (item.isOutOfStock) return;
    const variants = extractProductVariants(item);
    if (variants.length > 1 && qty === 0) {
      openVariantPicker({
        product: item,
        title: displayName,
        basePrice: item.price,
        imageUrl: item.imageUrl,
        accentColor: FOOD_ACCENT,
        variants,
        onConfirm: (selected) => {
          cartStore.addItem({
            id: item.id,
            name: `${item.name} (${selected.label})`,
            price: selected.price ?? item.price,
            originalPrice: selected.oldPrice ?? item.originalPrice,
            image: item.imageUrl,
            category: 'food',
            selectedSize: selected.size,
            selectedColor: selected.color,
          });
          onAddToCart?.(item);
        },
      });
      return;
    }

    const pageX = e?.nativeEvent?.pageX || 100;
    const pageY = e?.nativeEvent?.pageY || 200;

    triggerFlyToCart({
      startX: pageX - 18,
      startY: pageY - 18,
      imageUrl: item.imageUrl,
      onComplete: () => {
        cartStore.addItem({
          id: item.id,
          name: item.name,
          price: item.price,
          originalPrice: item.originalPrice,
          image: item.imageUrl,
          category: 'food',
        });
        onAddToCart?.(item);
      },
    });
  };

  return (
    <TouchableOpacity
      activeOpacity={0.9}
      onPress={handleOpenDetails}
      style={{
        width: cardWidth ?? '48.5%',
        borderRadius: 12,
        backgroundColor: isDarkMode ? '#1E293B' : '#FFFFFF',
        borderWidth: 1,
        borderColor: isDarkMode ? '#334155' : '#E5E7EB',
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1.5 },
        shadowOpacity: isDarkMode ? 0.18 : 0.05,
        shadowRadius: 4,
        elevation: 2,
      }}
    >
      {/* Top Image Section */}
      <View
        style={{
          width: '100%',
          height: 126,
          backgroundColor: isDarkMode ? '#0F172A' : '#F8FAFC',
          position: 'relative',
        }}
      >
        {Boolean(item.imageUrl) ? (
          <Image
            source={{ uri: item.imageUrl }}
            style={{ width: '100%', height: '100%' }}
            resizeMode="cover"
          />
        ) : (
          <View className="w-full h-full items-center justify-center">
            <Ionicons name="fast-food-outline" size={28} color="#9CA3AF" />
          </View>
        )}

        {/* Top-Left Discount / Hot Badge */}
        {(item.discountBadge || item.isHot) && (
          <View
            style={{
              position: 'absolute',
              top: 0,
              left: 8,
              backgroundColor: FOOD_ACCENT,
              paddingHorizontal: 7,
              paddingVertical: 3,
              borderBottomLeftRadius: 6,
              borderBottomRightRadius: 6,
            }}
          >
            <Text className="text-white text-[9px] font-black uppercase">
              {item.discountBadge || 'HOT'}
            </Text>
          </View>
        )}

        {/* Top-Right Wishlist Button */}
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={(e) => {
            e?.stopPropagation?.();
            toggleWishlist({
              id: item.id,
              title: item.name,
              price: item.price,
              image: item.imageUrl,
            });
          }}
          style={{
            position: 'absolute',
            top: 7,
            right: 7,
            width: 26,
            height: 26,
            borderRadius: 13,
            backgroundColor: 'rgba(255, 255, 255, 0.92)',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Ionicons
            name={isFaved ? 'heart' : 'heart-outline'}
            size={14}
            color={isFaved ? '#EF4444' : '#64748B'}
          />
        </TouchableOpacity>

        {/* Bottom-Right Floating Circular Add (+) Button */}
        {item.isOutOfStock ? (
          <View
            style={{
              position: 'absolute',
              bottom: 7,
              right: 7,
              backgroundColor: '#FEF3C7',
              paddingHorizontal: 7,
              paddingVertical: 3,
              borderRadius: 10,
            }}
          >
            <Text className="text-amber-800 text-[9px] font-black">
              {isBangla ? 'স্টক শেষ' : 'Out'}
            </Text>
          </View>
        ) : (
          <CardCartStepper
            quantity={qty}
            accentColor={FOOD_ACCENT}
            onAdd={handleAdd}
            onDecrement={() => decrement(item.id)}
            style={{ position: 'absolute', bottom: 7, right: 7 }}
          />
        )}
      </View>

      {/* Compact Footer (Matching Ecommerce Card) */}
      <View style={{ paddingHorizontal: 10, paddingVertical: 8 }}>
        <Text
          numberOfLines={2}
          style={{
            fontSize: 11.5,
            fontWeight: '700',
            lineHeight: 15,
            minHeight: 30,
            color: isDarkMode ? '#F8FAFC' : '#111827',
          }}
        >
          {displayName}
        </Text>

        <View className="flex-row items-center justify-between mt-1">
          <View className="flex-row items-center gap-1.5">
            <Text style={{ fontSize: 13.5, fontWeight: '900', color: FOOD_ACCENT }}>
              ৳{formatAmount(item.price)}
            </Text>
            {hasDiscount ? (
              <Text
                style={{
                  fontSize: 10.5,
                  color: isDarkMode ? '#64748B' : '#9CA3AF',
                  textDecorationLine: 'line-through',
                }}
              >
                ৳{formatAmount(item.originalPrice)}
              </Text>
            ) : null}
          </View>

          {item.rating ? (
            <View className="flex-row items-center gap-0.5">
              <Ionicons name="star" size={11} color="#F59E0B" />
              <Text
                style={{
                  fontSize: 10.5,
                  fontWeight: '700',
                  color: isDarkMode ? '#CBD5E1' : '#475569',
                }}
              >
                {item.rating}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
    </TouchableOpacity>
  );
};
