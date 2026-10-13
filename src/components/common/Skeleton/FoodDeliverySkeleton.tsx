import React from 'react';
import { View, ScrollView, Dimensions } from 'react-native';
import { useTheme } from '../../../context/ThemeContext';
import { ShimmerBox } from './ShimmerBox';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export const FoodDeliverySkeleton: React.FC = () => {
  const { isDarkMode } = useTheme();
  const cardBg = isDarkMode ? '#1E293B' : '#FFFFFF';
  const borderColor = isDarkMode ? '#334155' : '#E2E8F0';

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: 120 }}
      className={`flex-1 ${isDarkMode ? 'bg-[#0B1120]' : 'bg-[#F8FAFC]'}`}
    >
      {/* 1. Food Hero Section (Warm Vibrant Orange Tint) */}
      <View className="px-4 pt-3 pb-2">
        <View
          style={{ backgroundColor: isDarkMode ? '#431407' : '#FFF7ED', borderColor: isDarkMode ? '#9A3412' : '#FED7AA' }}
          className="w-full h-52 rounded-3xl p-5 border justify-between overflow-hidden shadow-xs relative"
        >
          <View className="gap-2.5 max-w-[260px]">
            <ShimmerBox width={100} height={20} borderRadius={10} />
            <ShimmerBox width={210} height={28} borderRadius={8} />
            <ShimmerBox width={160} height={14} borderRadius={6} />
          </View>
          <View className="flex-row items-center gap-2">
            <ShimmerBox width={120} height={40} borderRadius={20} />
            <ShimmerBox width={110} height={40} borderRadius={20} />
          </View>
        </View>
      </View>

      {/* 2. Delivery Location & Search Bar Placeholder */}
      <View className="px-4 my-2">
        <View
          style={{ backgroundColor: cardBg, borderColor }}
          className="w-full h-14 rounded-2xl border px-4 flex-row items-center justify-between shadow-xs"
        >
          <View className="flex-row items-center gap-3">
            <ShimmerBox width={24} height={24} borderRadius={12} />
            <ShimmerBox width={160} height={16} borderRadius={6} />
          </View>
          <ShimmerBox width={32} height={32} borderRadius={16} />
        </View>
      </View>

      {/* 3. Favourite Cuisines Carousel (Biryani, Burger, Pizza, etc.) */}
      <View className="my-3">
        <View className="px-4 flex-row items-center justify-between mb-3">
          <ShimmerBox width={150} height={20} borderRadius={6} />
          <ShimmerBox width={60} height={14} borderRadius={6} />
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16, gap: 14 }}
        >
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <View key={i} className="items-center gap-2">
              <View
                style={{ backgroundColor: cardBg, borderColor }}
                className="w-18 h-18 rounded-full border p-1 justify-center items-center shadow-xs"
              >
                <ShimmerBox width={60} height={60} borderRadius={30} />
              </View>
              <ShimmerBox width={55} height={12} borderRadius={4} />
            </View>
          ))}
        </ScrollView>
      </View>

      {/* 4. Daily Deals Dishes Carousel with Delivery Time Badges */}
      <View className="my-3">
        <View className="px-4 flex-row items-center justify-between mb-3">
          <ShimmerBox width={140} height={20} borderRadius={6} />
          <ShimmerBox width={60} height={14} borderRadius={6} />
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
        >
          {[1, 2, 3, 4].map((i) => (
            <View
              key={i}
              style={{ width: 175, backgroundColor: cardBg, borderColor }}
              className="p-3 rounded-2xl border shadow-xs"
            >
              <View className="relative">
                <ShimmerBox width="100%" height={120} borderRadius={14} />
                {/* 25-30 min badge */}
                <View className="absolute top-2 left-2">
                  <ShimmerBox width={65} height={18} borderRadius={9} />
                </View>
              </View>

              <View className="mt-2.5 gap-1.5">
                <ShimmerBox width={60} height={10} borderRadius={4} />
                <ShimmerBox width="90%" height={14} borderRadius={5} />
                <ShimmerBox width={45} height={12} borderRadius={4} />
              </View>

              <View className="flex-row items-center justify-between mt-3 pt-1.5 border-t border-slate-100 dark:border-slate-800">
                <ShimmerBox width={60} height={16} borderRadius={5} />
                <ShimmerBox width={32} height={32} borderRadius={16} />
              </View>
            </View>
          ))}
        </ScrollView>
      </View>

      {/* 5. Popular Kitchens / Restaurants (Wide Cards with Cover Photo & Logo) */}
      <View className="px-4 my-3">
        <View className="flex-row items-center justify-between mb-3">
          <ShimmerBox width={160} height={20} borderRadius={6} />
          <ShimmerBox width={60} height={14} borderRadius={6} />
        </View>

        {[1, 2].map((i) => (
          <View
            key={i}
            style={{ backgroundColor: cardBg, borderColor }}
            className="w-full rounded-2xl border overflow-hidden mb-3.5 shadow-xs"
          >
            {/* Restaurant Cover Image */}
            <ShimmerBox width="100%" height={140} borderRadius={0} />

            <View className="p-4 gap-2">
              <View className="flex-row items-center justify-between">
                <View className="flex-row items-center gap-2.5">
                  <ShimmerBox width={36} height={36} borderRadius={18} />
                  <View className="gap-1">
                    <ShimmerBox width={130} height={15} borderRadius={5} />
                    <ShimmerBox width={85} height={11} borderRadius={4} />
                  </View>
                </View>
                <ShimmerBox width={45} height={20} borderRadius={6} />
              </View>

              <View className="flex-row items-center gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                <ShimmerBox width={65} height={12} borderRadius={4} />
                <ShimmerBox width={65} height={12} borderRadius={4} />
                <ShimmerBox width={80} height={12} borderRadius={4} />
              </View>
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  );
};
