import React from 'react';
import { View, ScrollView, Dimensions } from 'react-native';
import { useTheme } from '../../../context/ThemeContext';
import { ShimmerBox } from './ShimmerBox';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export const GrocerySkeleton: React.FC = () => {
  const { isDarkMode } = useTheme();
  const cardBg = isDarkMode ? '#1E293B' : '#FFFFFF';
  const borderColor = isDarkMode ? '#334155' : '#E2E8F0';

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: 120 }}
      className={`flex-1 ${isDarkMode ? 'bg-[#0B1120]' : 'bg-[#F8FAFC]'}`}
    >
      {/* 1. Grocery Full-Width Hero Section */}
      <View className="px-4 pt-3 pb-2">
        <View
          style={{ backgroundColor: isDarkMode ? '#064E3B' : '#ECFDF5', borderColor: isDarkMode ? '#047857' : '#A7F3D0' }}
          className="w-full h-56 rounded-3xl p-5 border justify-between overflow-hidden shadow-xs relative"
        >
          <View className="gap-2.5">
            <ShimmerBox width={120} height={22} borderRadius={11} />
            <ShimmerBox width={220} height={28} borderRadius={8} />
            <ShimmerBox width={180} height={14} borderRadius={6} />
          </View>
          <View className="flex-row items-center gap-2">
            <ShimmerBox width={110} height={38} borderRadius={19} />
            <ShimmerBox width={110} height={38} borderRadius={19} />
          </View>
        </View>
      </View>

      {/* 2. Shop By Category Horizontal Circle Icons */}
      <View className="my-4">
        <View className="px-4 flex-row items-center justify-between mb-3">
          <ShimmerBox width={140} height={18} borderRadius={6} />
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
                className="w-16 h-16 rounded-full border p-1 justify-center items-center shadow-xs"
              >
                <ShimmerBox width={50} height={50} borderRadius={25} />
              </View>
              <ShimmerBox width={60} height={12} borderRadius={4} />
            </View>
          ))}
        </ScrollView>
      </View>

      {/* 3. Special Savings Promo Card */}
      <View className="px-4 my-2">
        <View
          style={{ backgroundColor: isDarkMode ? '#132E27' : '#F0FDF4', borderColor: isDarkMode ? '#065F46' : '#BBF7D0' }}
          className="w-full h-36 rounded-2xl border p-4 flex-row items-center justify-between shadow-xs"
        >
          <View className="flex-1 pr-3 gap-2">
            <ShimmerBox width={90} height={18} borderRadius={9} />
            <ShimmerBox width="90%" height={22} borderRadius={6} />
            <ShimmerBox width={100} height={30} borderRadius={15} />
          </View>
          <ShimmerBox width={100} height={100} borderRadius={18} />
        </View>
      </View>

      {/* 4. Happy Hour Flash Deals Carousel */}
      <View className="my-4">
        <View className="px-4 flex-row items-center justify-between mb-3">
          <View className="flex-row items-center gap-2">
            <ShimmerBox width={150} height={20} borderRadius={6} />
            <ShimmerBox width={70} height={20} borderRadius={10} />
          </View>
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
              style={{ width: 155, backgroundColor: cardBg, borderColor }}
              className="p-3 rounded-2xl border shadow-xs"
            >
              <ShimmerBox width="100%" height={120} borderRadius={14} />
              <View className="mt-2.5 gap-1.5">
                <ShimmerBox width={45} height={10} borderRadius={4} />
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

      {/* 5. Meat & Fish Dual Promo Banners */}
      <View className="px-4 my-2 gap-3.5">
        {/* Meat Banner (Warm Orange Tint) */}
        <View
          style={{ backgroundColor: isDarkMode ? '#451A03' : '#FEF3C7', borderColor: isDarkMode ? '#78350F' : '#FDE68A' }}
          className="w-full h-36 rounded-3xl border p-4 flex-row items-center justify-between shadow-xs"
        >
          <View className="flex-1 pr-3 gap-2">
            <ShimmerBox width={85} height={16} borderRadius={8} />
            <ShimmerBox width={140} height={24} borderRadius={6} />
            <ShimmerBox width={95} height={30} borderRadius={15} />
          </View>
          <ShimmerBox width={100} height={100} borderRadius={20} />
        </View>

        {/* Fish Banner (Teal Tint) */}
        <View
          style={{ backgroundColor: isDarkMode ? '#064E3B' : '#D1FAE5', borderColor: isDarkMode ? '#065F46' : '#A7F3D0' }}
          className="w-full h-36 rounded-3xl border p-4 flex-row items-center justify-between shadow-xs"
        >
          <ShimmerBox width={100} height={100} borderRadius={20} />
          <View className="flex-1 pl-4 gap-2 items-end">
            <ShimmerBox width={85} height={16} borderRadius={8} />
            <ShimmerBox width={140} height={24} borderRadius={6} />
            <ShimmerBox width={95} height={30} borderRadius={15} />
          </View>
        </View>
      </View>

      {/* 6. Stock Up On Essentials Hero Card */}
      <View className="px-4 my-4">
        <View
          style={{ backgroundColor: isDarkMode ? '#064E3B' : '#059669' }}
          className="w-full p-5 rounded-3xl gap-3 shadow-md"
        >
          <ShimmerBox width={120} height={18} borderRadius={9} />
          <ShimmerBox width={200} height={26} borderRadius={6} />
          <ShimmerBox width="90%" height={14} borderRadius={5} />
          <ShimmerBox width={110} height={36} borderRadius={18} />
          <View className="w-full h-44 rounded-2xl overflow-hidden mt-1">
            <ShimmerBox width="100%" height="100%" borderRadius={16} />
          </View>
        </View>
      </View>

      {/* 7. Organic Veg & Fresh Fruits Dual Cards */}
      <View className="px-4 my-2 gap-3.5">
        {[1, 2].map((i) => (
          <View
            key={i}
            style={{ backgroundColor: cardBg, borderColor }}
            className="w-full h-32 rounded-3xl border p-4 flex-row items-center justify-between shadow-xs"
          >
            <View className="flex-1 pr-3 gap-2">
              <ShimmerBox width={80} height={16} borderRadius={8} />
              <ShimmerBox width={150} height={18} borderRadius={5} />
              <ShimmerBox width={90} height={28} borderRadius={14} />
            </View>
            <ShimmerBox width={90} height={90} borderRadius={18} />
          </View>
        ))}
      </View>
    </ScrollView>
  );
};
