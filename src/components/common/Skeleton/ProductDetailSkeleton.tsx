import React from 'react';
import { View, ScrollView, Dimensions } from 'react-native';
import { useTheme } from '../../../context/ThemeContext';
import { ShimmerBox } from './ShimmerBox';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export const ProductDetailSkeleton: React.FC = () => {
  const { isDarkMode } = useTheme();
  const cardBg = isDarkMode ? '#1E293B' : '#FFFFFF';
  const borderColor = isDarkMode ? '#334155' : '#E2E8F0';

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: 120 }}
      className={`flex-1 ${isDarkMode ? 'bg-[#0B1120]' : 'bg-[#F8FAFC]'}`}
    >
      {/* 1. Header Bar Placeholder */}
      <View className="px-4 py-3 flex-row items-center justify-between border-b border-slate-100 dark:border-slate-800">
        <ShimmerBox width={40} height={40} borderRadius={20} />
        <ShimmerBox width={140} height={18} borderRadius={8} />
        <View className="flex-row items-center gap-2">
          <ShimmerBox width={40} height={40} borderRadius={20} />
          <ShimmerBox width={40} height={40} borderRadius={20} />
        </View>
      </View>

      {/* 2. Main Product Image Hero Container */}
      <View className="p-4">
        <View
          style={{ backgroundColor: cardBg, borderColor }}
          className="w-full h-80 rounded-3xl border overflow-hidden p-3 justify-center items-center shadow-xs"
        >
          <ShimmerBox width="92%" height="92%" borderRadius={20} />
        </View>

        {/* Thumbnails Row */}
        <View className="flex-row items-center justify-center gap-3 mt-3">
          {[1, 2, 3, 4].map((i) => (
            <View
              key={i}
              style={{ backgroundColor: cardBg, borderColor }}
              className="w-16 h-16 rounded-xl border p-1"
            >
              <ShimmerBox width="100%" height="100%" borderRadius={8} />
            </View>
          ))}
        </View>
      </View>

      {/* 3. Product Info Card */}
      <View
        style={{ backgroundColor: cardBg, borderColor }}
        className="mx-4 p-5 rounded-3xl border shadow-xs gap-3.5 mb-4"
      >
        {/* Badges / Brand Tag */}
        <View className="flex-row items-center gap-2">
          <ShimmerBox width={75} height={20} borderRadius={10} />
          <ShimmerBox width={90} height={20} borderRadius={10} />
        </View>

        {/* Title Lines */}
        <View className="gap-2">
          <ShimmerBox width="95%" height={22} borderRadius={6} />
          <ShimmerBox width="70%" height={22} borderRadius={6} />
        </View>

        {/* Rating and Sales Count */}
        <View className="flex-row items-center gap-3">
          <ShimmerBox width={70} height={14} borderRadius={5} />
          <ShimmerBox width={90} height={14} borderRadius={5} />
        </View>

        {/* Price & Discount Row */}
        <View className="flex-row items-center gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <ShimmerBox width={100} height={28} borderRadius={8} />
          <ShimmerBox width={70} height={18} borderRadius={6} />
          <ShimmerBox width={65} height={22} borderRadius={11} />
        </View>
      </View>

      {/* 4. Variants / Sizes Placeholder */}
      <View
        style={{ backgroundColor: cardBg, borderColor }}
        className="mx-4 p-5 rounded-3xl border shadow-xs gap-3 mb-4"
      >
        <ShimmerBox width={110} height={16} borderRadius={6} />
        <View className="flex-row items-center gap-2.5">
          {[1, 2, 3].map((i) => (
            <ShimmerBox key={i} width={80} height={36} borderRadius={18} />
          ))}
        </View>
      </View>

      {/* 5. Action Buttons (Quantity + Cart / Buy) */}
      <View className="px-4 flex-row items-center gap-3 mb-5">
        <ShimmerBox width={120} height={50} borderRadius={25} />
        <View className="flex-1">
          <ShimmerBox width="100%" height={50} borderRadius={25} />
        </View>
      </View>

      {/* 6. Tabs & Description Skeleton */}
      <View
        style={{ backgroundColor: cardBg, borderColor }}
        className="mx-4 p-5 rounded-3xl border shadow-xs gap-3"
      >
        <View className="flex-row items-center gap-4 border-b border-slate-100 dark:border-slate-800 pb-3">
          <ShimmerBox width={90} height={20} borderRadius={6} />
          <ShimmerBox width={90} height={20} borderRadius={6} />
          <ShimmerBox width={70} height={20} borderRadius={6} />
        </View>

        <View className="gap-2.5 mt-2">
          <ShimmerBox width="100%" height={14} borderRadius={5} />
          <ShimmerBox width="95%" height={14} borderRadius={5} />
          <ShimmerBox width="88%" height={14} borderRadius={5} />
          <ShimmerBox width="60%" height={14} borderRadius={5} />
        </View>
      </View>
    </ScrollView>
  );
};
