import React from 'react';
import { View, ScrollView, Dimensions } from 'react-native';
import { useTheme } from '../../../context/ThemeContext';
import { ShimmerBox } from './ShimmerBox';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export const CategoryScreenSkeleton: React.FC = () => {
  const { isDarkMode } = useTheme();
  const cardBg = isDarkMode ? '#1E293B' : '#FFFFFF';
  const borderColor = isDarkMode ? '#334155' : '#E2E8F0';
  const cardWidth = (SCREEN_WIDTH - 44) / 2;

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: 100 }}
      className={`flex-1 ${isDarkMode ? 'bg-[#0B1120]' : 'bg-[#F8FAFC]'}`}
    >
      {/* 1. Header Banner Skeleton */}
      <View className="px-4 pt-3 pb-2">
        <View
          style={{ backgroundColor: cardBg, borderColor }}
          className="w-full h-36 rounded-3xl p-5 border justify-between overflow-hidden relative shadow-xs"
        >
          <View className="gap-2.5">
            <ShimmerBox width={90} height={20} borderRadius={10} />
            <ShimmerBox width={180} height={26} borderRadius={8} />
            <ShimmerBox width={140} height={14} borderRadius={6} />
          </View>
          <View className="flex-row items-center gap-2">
            <ShimmerBox width={70} height={18} borderRadius={12} />
          </View>
        </View>
      </View>

      {/* 2. Subcategory Carousel Pills Skeleton */}
      <View className="my-3">
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16, gap: 10 }}
        >
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <View
              key={i}
              style={{ backgroundColor: cardBg, borderColor }}
              className="px-4 py-2.5 rounded-full border flex-row items-center gap-2"
            >
              <ShimmerBox width={18} height={18} borderRadius={9} />
              <ShimmerBox width={i % 2 === 0 ? 70 : 90} height={14} borderRadius={6} />
            </View>
          ))}
        </ScrollView>
      </View>

      {/* 3. Filter Bar Skeleton */}
      <View className="px-4 flex-row items-center justify-between my-2">
        <ShimmerBox width={120} height={16} borderRadius={6} />
        <View className="flex-row items-center gap-2">
          <ShimmerBox width={85} height={34} borderRadius={17} />
          <ShimmerBox width={85} height={34} borderRadius={17} />
        </View>
      </View>

      {/* 4. Product Cards Grid Skeleton (2 Columns) */}
      <View className="px-4 flex-row flex-wrap justify-between mt-2">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <View
            key={i}
            style={{
              width: cardWidth,
              backgroundColor: cardBg,
              borderColor,
            }}
            className="p-3 rounded-2xl border mb-3 shadow-xs"
          >
            {/* Product Image Box */}
            <ShimmerBox width="100%" height={cardWidth - 24} borderRadius={16} />

            {/* Brand / Category Line */}
            <View className="mt-2.5 mb-1.5 flex-row items-center justify-between">
              <ShimmerBox width={50} height={10} borderRadius={4} />
              <ShimmerBox width={35} height={14} borderRadius={6} />
            </View>

            {/* Title Lines */}
            <View className="gap-1.5 my-1">
              <ShimmerBox width="90%" height={13} borderRadius={5} />
              <ShimmerBox width="65%" height={13} borderRadius={5} />
            </View>

            {/* Rating Stars Line */}
            <View className="my-1.5 flex-row items-center gap-1.5">
              <ShimmerBox width={45} height={11} borderRadius={4} />
              <ShimmerBox width={30} height={11} borderRadius={4} />
            </View>

            {/* Price & Action Button Row */}
            <View className="flex-row items-center justify-between mt-2 pt-1 border-t border-slate-100 dark:border-slate-800">
              <View className="gap-1">
                <ShimmerBox width={55} height={16} borderRadius={5} />
                <ShimmerBox width={40} height={11} borderRadius={4} />
              </View>
              <ShimmerBox width={34} height={34} borderRadius={17} />
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  );
};
