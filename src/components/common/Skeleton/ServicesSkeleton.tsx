import React from 'react';
import { View, ScrollView, Dimensions } from 'react-native';
import { useTheme } from '../../../context/ThemeContext';
import { ShimmerBox } from './ShimmerBox';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export const ServicesSkeleton: React.FC = () => {
  const { isDarkMode } = useTheme();
  const cardBg = isDarkMode ? '#1E293B' : '#FFFFFF';
  const borderColor = isDarkMode ? '#334155' : '#E2E8F0';
  const serviceAreaWidth = (SCREEN_WIDTH - 44) / 3;

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: 120 }}
      className={`flex-1 ${isDarkMode ? 'bg-[#0B1120]' : 'bg-[#F8FAFC]'}`}
    >
      {/* 1. Services Hero Banner (Indigo / Violet Service Tint) */}
      <View className="px-4 pt-3 pb-2">
        <View
          style={{ backgroundColor: isDarkMode ? '#1E1B4B' : '#EEF2FF', borderColor: isDarkMode ? '#4338CA' : '#C7D2FE' }}
          className="w-full h-52 rounded-3xl p-5 border justify-between overflow-hidden shadow-xs relative"
        >
          <View className="gap-2.5 max-w-[260px]">
            <ShimmerBox width={120} height={20} borderRadius={10} />
            <ShimmerBox width={220} height={28} borderRadius={8} />
            <ShimmerBox width={170} height={14} borderRadius={6} />
          </View>
          <View className="flex-row items-center gap-2">
            <ShimmerBox width={130} height={38} borderRadius={19} />
          </View>
        </View>
      </View>

      {/* 2. Browse by Service Areas (3x2 Grid Cards: AC, Plumbing, Electrical, Cleaning...) */}
      <View className="px-4 my-4">
        <View className="flex-row items-center justify-between mb-3">
          <ShimmerBox width={160} height={20} borderRadius={6} />
          <ShimmerBox width={60} height={14} borderRadius={6} />
        </View>
        <View className="flex-row flex-wrap justify-between gap-y-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <View
              key={i}
              style={{ width: serviceAreaWidth, backgroundColor: cardBg, borderColor }}
              className="p-3 rounded-2xl border items-center gap-2 shadow-xs"
            >
              <ShimmerBox width={46} height={46} borderRadius={23} />
              <ShimmerBox width={65} height={11} borderRadius={4} />
            </View>
          ))}
        </View>
      </View>

      {/* 3. Deep Home Cleaning Promo Banner */}
      <View className="px-4 my-2">
        <View
          style={{ backgroundColor: isDarkMode ? '#311042' : '#FAF5FF', borderColor: isDarkMode ? '#6B21A8' : '#E9D5FF' }}
          className="w-full h-36 rounded-2xl border p-4 flex-row items-center justify-between shadow-xs"
        >
          <View className="flex-1 pr-3 gap-2">
            <ShimmerBox width={95} height={18} borderRadius={9} />
            <ShimmerBox width="90%" height={20} borderRadius={6} />
            <ShimmerBox width={110} height={32} borderRadius={16} />
          </View>
          <ShimmerBox width={95} height={95} borderRadius={18} />
        </View>
      </View>

      {/* 4. Popular Service Booking Cards (Wide List Cards with Duration & Book Button) */}
      <View className="px-4 my-3">
        <View className="flex-row items-center justify-between mb-3">
          <ShimmerBox width={160} height={20} borderRadius={6} />
          <ShimmerBox width={60} height={14} borderRadius={6} />
        </View>

        {[1, 2, 3].map((i) => (
          <View
            key={i}
            style={{ backgroundColor: cardBg, borderColor }}
            className="w-full p-4 rounded-2xl border flex-row items-center justify-between mb-3 shadow-xs"
          >
            <View className="flex-1 pr-3 gap-1.5">
              <View className="flex-row items-center gap-2">
                <ShimmerBox width={65} height={16} borderRadius={8} />
                <ShimmerBox width={45} height={14} borderRadius={4} />
              </View>
              <ShimmerBox width={160} height={16} borderRadius={5} />
              <ShimmerBox width={120} height={12} borderRadius={4} />
              <View className="flex-row items-center gap-3 pt-1">
                <ShimmerBox width={60} height={18} borderRadius={6} />
                <ShimmerBox width={85} height={13} borderRadius={4} />
              </View>
            </View>

            <View className="items-end gap-2.5">
              <ShimmerBox width={75} height={75} borderRadius={16} />
              <ShimmerBox width={85} height={32} borderRadius={16} />
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  );
};
