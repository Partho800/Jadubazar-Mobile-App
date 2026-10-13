import React from 'react';
import { View, ScrollView, Dimensions } from 'react-native';
import { useTheme } from '../../../context/ThemeContext';
import { ShimmerBox } from './ShimmerBox';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export const EcommerceSkeleton: React.FC = () => {
  const { isDarkMode } = useTheme();
  const cardBg = isDarkMode ? '#1E293B' : '#FFFFFF';
  const borderColor = isDarkMode ? '#334155' : '#E2E8F0';
  const categoryCardWidth = (SCREEN_WIDTH - 44) / 4;
  const productCardWidth = (SCREEN_WIDTH - 44) / 2;

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: 120 }}
      className={`flex-1 ${isDarkMode ? 'bg-[#0B1120]' : 'bg-[#F8FAFC]'}`}
    >
      {/* 1. Giant Fashion & Tech Hero Banner */}
      <View className="mb-4">
        <View
          style={{ backgroundColor: isDarkMode ? '#1E1B4B' : '#EEF2FF' }}
          className="w-full h-[400px] p-6 justify-between overflow-hidden relative"
        >
          <View className="pt-8 gap-3 max-w-[280px]">
            <ShimmerBox width={100} height={22} borderRadius={11} />
            <ShimmerBox width={220} height={32} borderRadius={8} />
            <ShimmerBox width={180} height={32} borderRadius={8} />
            <ShimmerBox width={240} height={15} borderRadius={6} />
          </View>
          <View className="flex-row items-center gap-3 pb-4">
            <ShimmerBox width={130} height={44} borderRadius={22} />
            <ShimmerBox width={120} height={44} borderRadius={22} />
          </View>
        </View>
      </View>

      {/* 2. Feature Badges 4-Grid Row */}
      <View className="px-4 mb-5">
        <View
          style={{ backgroundColor: cardBg, borderColor }}
          className="w-full p-4 rounded-2xl border flex-row items-center justify-between shadow-xs"
        >
          {[1, 2, 3, 4].map((i) => (
            <View key={i} className="items-center gap-1.5 flex-1">
              <ShimmerBox width={32} height={32} borderRadius={16} />
              <ShimmerBox width={50} height={10} borderRadius={4} />
            </View>
          ))}
        </View>
      </View>

      {/* 3. Flash Deals with Countdown Clock */}
      <View className="my-3">
        <View className="px-4 flex-row items-center justify-between mb-3">
          <View className="flex-row items-center gap-2.5">
            <ShimmerBox width={110} height={22} borderRadius={6} />
            {/* Clock timer boxes */}
            <View className="flex-row items-center gap-1">
              <ShimmerBox width={26} height={26} borderRadius={6} />
              <ShimmerBox width={26} height={26} borderRadius={6} />
              <ShimmerBox width={26} height={26} borderRadius={6} />
            </View>
          </View>
          <ShimmerBox width={65} height={14} borderRadius={6} />
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
        >
          {[1, 2, 3, 4].map((i) => (
            <View
              key={i}
              style={{ width: 160, backgroundColor: cardBg, borderColor }}
              className="p-3 rounded-2xl border shadow-xs"
            >
              <ShimmerBox width="100%" height={140} borderRadius={14} />
              <View className="mt-2.5 gap-1.5">
                <ShimmerBox width={50} height={10} borderRadius={4} />
                <ShimmerBox width="90%" height={13} borderRadius={5} />
                <ShimmerBox width="60%" height={13} borderRadius={5} />
              </View>
              <View className="flex-row items-center justify-between mt-3 pt-1.5 border-t border-slate-100 dark:border-slate-800">
                <ShimmerBox width={55} height={16} borderRadius={5} />
                <ShimmerBox width={30} height={30} borderRadius={15} />
              </View>
            </View>
          ))}
        </ScrollView>
      </View>

      {/* 4. Shop By Category (4x2 Grid Cards) */}
      <View className="px-4 my-4">
        <View className="flex-row items-center justify-between mb-3">
          <ShimmerBox width={140} height={20} borderRadius={6} />
          <ShimmerBox width={65} height={14} borderRadius={6} />
        </View>
        <View className="flex-row flex-wrap justify-between gap-y-3">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <View
              key={i}
              style={{ width: categoryCardWidth, backgroundColor: cardBg, borderColor }}
              className="p-2 rounded-2xl border items-center gap-2 shadow-xs"
            >
              <ShimmerBox width="100%" height={60} borderRadius={12} />
              <ShimmerBox width={50} height={10} borderRadius={4} />
            </View>
          ))}
        </View>
      </View>

      {/* 5. Electronics & Gadgets Showcase Grid */}
      <View className="px-4 my-3">
        <View className="flex-row items-center justify-between mb-3">
          <ShimmerBox width={160} height={20} borderRadius={6} />
          <ShimmerBox width={65} height={14} borderRadius={6} />
        </View>
        <View className="flex-row flex-wrap justify-between">
          {[1, 2, 3, 4].map((i) => (
            <View
              key={i}
              style={{ width: productCardWidth, backgroundColor: cardBg, borderColor }}
              className="p-3 rounded-2xl border mb-3 shadow-xs"
            >
              <ShimmerBox width="100%" height={productCardWidth - 24} borderRadius={14} />
              <View className="mt-2.5 gap-1.5">
                <ShimmerBox width={45} height={10} borderRadius={4} />
                <ShimmerBox width="90%" height={13} borderRadius={5} />
                <ShimmerBox width="60%" height={13} borderRadius={5} />
              </View>
              <View className="flex-row items-center justify-between mt-3 pt-1.5 border-t border-slate-100 dark:border-slate-800">
                <ShimmerBox width={60} height={16} borderRadius={5} />
                <ShimmerBox width={30} height={30} borderRadius={15} />
              </View>
            </View>
          ))}
        </View>
      </View>
    </ScrollView>
  );
};
