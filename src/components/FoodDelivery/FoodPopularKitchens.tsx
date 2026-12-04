import React, { useState } from 'react';
import {
  View,
  TouchableOpacity,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { AppText as Text } from '../common/AppText';
import { resolveImageUrl } from '../../api/config';

export interface KitchenLocationItem {
  id: string;
  name: string;
  categories: string;
  rating: number;
  deliveryTime: string;
  logoUrl: string;
  isActive?: boolean;
}

interface FoodPopularKitchensProps {
  restaurants?: KitchenLocationItem[];
  onKitchenPress?: (kitchen: KitchenLocationItem) => void;
  onMenuPress?: (kitchen: KitchenLocationItem) => void;
}

const FOOD_ACCENT = '#FF6B00';

export const FoodPopularKitchens: React.FC<FoodPopularKitchensProps> = ({
  restaurants,
  onKitchenPress,
  onMenuPress,
}) => {
  const { isDarkMode } = useTheme();
  const { isBangla } = useLanguage();
  const [selectedId, setSelectedId] = useState<string>('');

  const displayRestaurants = restaurants && restaurants.length > 0 ? restaurants : [];
  if (displayRestaurants.length === 0) {
    return null;
  }

  return (
    <View className="my-5 w-full relative">
      {/* 1. Header Row */}
      <View className="flex-row items-center justify-between px-4 mb-3.5 gap-2 w-full">
        <View className="flex-row items-center gap-2 flex-1 min-w-0 shrink">
          <Ionicons name="storefront" size={22} color={FOOD_ACCENT} />
          <Text
            numberOfLines={1}
            className={`text-lg sm:text-xl font-black tracking-tight shrink min-w-0 ${
              isDarkMode ? 'text-slate-50' : 'text-slate-900'
            }`}
          >
            JaduBazar Kitchen
          </Text>
        </View>
      </View>

      {/* 2. 2-Column Vertical Grid of Ecommerce-Style Kitchen Cards */}
      <View className="mx-4 flex-row flex-wrap justify-between gap-y-3">
        {displayRestaurants.map((item) => {
          const isSelected = selectedId === item.id || item.isActive;
          const imgUri = resolveImageUrl(
            (item as any).bannerUrl || (item as any).imageUrl || item.logoUrl
          );
          const displayName =
            isBangla && (item as any).nameBn ? (item as any).nameBn : item.name;

          return (
            <TouchableOpacity
              key={item.id}
              activeOpacity={0.9}
              onPress={() => {
                setSelectedId(item.id);
                onKitchenPress?.(item);
              }}
              style={{
                width: '48.5%',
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
              {/* Top Full-Width Image */}
              <View
                style={{
                  width: '100%',
                  height: 122,
                  backgroundColor: isDarkMode ? '#0F172A' : '#F8FAFC',
                  position: 'relative',
                }}
              >
                {Boolean(imgUri) ? (
                  <Image
                    source={{ uri: imgUri }}
                    style={{ width: '100%', height: '100%' }}
                    resizeMode="cover"
                  />
                ) : (
                  <View className="w-full h-full items-center justify-center">
                    <Ionicons name="storefront-outline" size={28} color="#9CA3AF" />
                  </View>
                )}

                {/* Top-Left Badge */}
                {(isSelected || Boolean(item.deliveryTime)) && (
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
                      {isSelected ? 'ACTIVE' : item.deliveryTime}
                    </Text>
                  </View>
                )}

                {/* Bottom-Right Floating Menu Button */}
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={(e) => {
                    e?.stopPropagation?.();
                    setSelectedId(item.id);
                    (onMenuPress || onKitchenPress)?.(item);
                  }}
                  hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                  style={{
                    position: 'absolute',
                    bottom: 7,
                    right: 7,
                    width: 30,
                    height: 30,
                    borderRadius: 15,
                    backgroundColor: '#FFFFFF',
                    borderWidth: 1,
                    borderColor: '#E5E7EB',
                    alignItems: 'center',
                    justifyContent: 'center',
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 1 },
                    shadowOpacity: 0.12,
                    shadowRadius: 3,
                    elevation: 3,
                  }}
                >
                  <Ionicons name="arrow-forward" size={16} color={FOOD_ACCENT} />
                </TouchableOpacity>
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
                  <View className="flex-row items-center gap-1">
                    <Ionicons name="star" size={11} color="#F59E0B" />
                    <Text
                      style={{
                        fontSize: 11,
                        fontWeight: '800',
                        color: isDarkMode ? '#CBD5E1' : '#334155',
                      }}
                    >
                      {item.rating}
                    </Text>
                  </View>

                  <View className="flex-row items-center gap-0.5">
                    <Text
                      style={{
                        fontSize: 11,
                        fontWeight: '800',
                        color: FOOD_ACCENT,
                      }}
                    >
                      {isBangla ? 'মেনু' : 'Menu'}
                    </Text>
                    <Ionicons name="chevron-forward" size={12} color={FOOD_ACCENT} />
                  </View>
                </View>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};
