import React from 'react';
import { View, ScrollView, Dimensions } from 'react-native';
import { useTheme } from '../../../context/ThemeContext';
import { ShimmerBox } from './ShimmerBox';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export const PharmacySkeleton: React.FC = () => {
  const { isDarkMode } = useTheme();
  const cardBg = isDarkMode ? '#1E293B' : '#FFFFFF';
  const borderColor = isDarkMode ? '#334155' : '#E2E8F0';
  const productCardWidth = (SCREEN_WIDTH - 44) / 2;

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: 120 }}
      className={`flex-1 ${isDarkMode ? 'bg-[#0B1120]' : 'bg-[#F8FAFC]'}`}
    >
      {/* 1. Pharmacy Hero Banner (Cyan / Teal Clinical Tint) */}
      <View className="px-4 pt-3 pb-2">
        <View
          style={{ backgroundColor: isDarkMode ? '#083344' : '#ECFEFF', borderColor: isDarkMode ? '#0E7490' : '#A5F3FC' }}
          className="w-full h-52 rounded-3xl p-5 border justify-between overflow-hidden shadow-xs relative"
        >
          <View className="gap-2.5 max-w-[260px]">
            <ShimmerBox width={110} height={20} borderRadius={10} />
            <ShimmerBox width={200} height={28} borderRadius={8} />
            <ShimmerBox width={160} height={14} borderRadius={6} />
          </View>
          <View className="flex-row items-center gap-2">
            <ShimmerBox width={125} height={38} borderRadius={19} />
            <ShimmerBox width={125} height={38} borderRadius={19} />
          </View>
        </View>
      </View>

      {/* 2. Upload Prescription Promo Card (Distinctive Pharmacy Card) */}
      <View className="px-4 my-3">
        <View
          style={{ backgroundColor: isDarkMode ? '#042F2E' : '#F0FDFA', borderColor: isDarkMode ? '#115E59' : '#99F6E4' }}
          className="w-full rounded-2xl border p-4 flex-row items-center justify-between shadow-xs"
        >
          <View className="flex-1 pr-3 gap-2">
            <ShimmerBox width={120} height={18} borderRadius={6} />
            <ShimmerBox width="95%" height={13} borderRadius={4} />
            <ShimmerBox width={130} height={32} borderRadius={16} />
          </View>
          <ShimmerBox width={64} height={64} borderRadius={32} />
        </View>
      </View>

      {/* 3. Pharmacy Categories Carousel (Medicines, Baby Care, Diagnostics) */}
      <View className="my-3">
        <View className="px-4 flex-row items-center justify-between mb-3">
          <ShimmerBox width={150} height={20} borderRadius={6} />
          <ShimmerBox width={60} height={14} borderRadius={6} />
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
        >
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <View
              key={i}
              style={{ backgroundColor: cardBg, borderColor }}
              className="p-3 rounded-2xl border items-center gap-2 w-24 shadow-xs"
            >
              <ShimmerBox width={46} height={46} borderRadius={23} />
              <ShimmerBox width={65} height={11} borderRadius={4} />
            </View>
          ))}
        </ScrollView>
      </View>

      {/* 4. Medicine Products Grid with Rx Badges (2 Columns) */}
      <View className="px-4 my-3">
        <View className="flex-row items-center justify-between mb-3">
          <ShimmerBox width={160} height={20} borderRadius={6} />
          <ShimmerBox width={60} height={14} borderRadius={6} />
        </View>
        <View className="flex-row flex-wrap justify-between">
          {[1, 2, 3, 4].map((i) => (
            <View
              key={i}
              style={{ width: productCardWidth, backgroundColor: cardBg, borderColor }}
              className="p-3 rounded-2xl border mb-3 shadow-xs"
            >
              {/* Product Image with Rx Badge */}
              <View className="relative">
                <ShimmerBox width="100%" height={productCardWidth - 24} borderRadius={14} />
                <View className="absolute top-2 left-2">
                  <ShimmerBox width={32} height={18} borderRadius={6} />
                </View>
              </View>

              <View className="mt-2.5 gap-1.5">
                <ShimmerBox width={50} height={10} borderRadius={4} />
                <ShimmerBox width="90%" height={13} borderRadius={5} />
                <ShimmerBox width={60} height={11} borderRadius={4} />
              </View>

              <View className="flex-row items-center justify-between mt-3 pt-1.5 border-t border-slate-100 dark:border-slate-800">
                <ShimmerBox width={55} height={16} borderRadius={5} />
                <ShimmerBox width={30} height={30} borderRadius={15} />
              </View>
            </View>
          ))}
        </View>
      </View>

      {/* 5. Healthcare Services (Doctor Consult, Lab Tests) */}
      <View className="px-4 my-2">
        <View className="flex-row items-center justify-between mb-3">
          <ShimmerBox width={170} height={20} borderRadius={6} />
          <ShimmerBox width={60} height={14} borderRadius={6} />
        </View>
        <View className="flex-row gap-3">
          {[1, 2].map((i) => (
            <View
              key={i}
              style={{ backgroundColor: cardBg, borderColor }}
              className="flex-1 p-3.5 rounded-2xl border gap-2 shadow-xs"
            >
              <ShimmerBox width={40} height={40} borderRadius={20} />
              <ShimmerBox width={90} height={14} borderRadius={5} />
              <ShimmerBox width={70} height={11} borderRadius={4} />
            </View>
          ))}
        </View>
      </View>
    </ScrollView>
  );
};
