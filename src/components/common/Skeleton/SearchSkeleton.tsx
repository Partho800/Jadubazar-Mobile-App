import React from 'react';
import { View } from 'react-native';
import { useTheme } from '../../../context/ThemeContext';
import { ShimmerBox } from './ShimmerBox';

export const SearchSkeleton: React.FC = () => {
  const { isDarkMode } = useTheme();
  const cardBg = isDarkMode ? '#1E293B' : '#FFFFFF';
  const borderColor = isDarkMode ? '#334155' : '#F1F5F9';

  return (
    <View style={{ paddingTop: 8 }}>
      {/* Header Count Skeleton */}
      <View style={{ marginBottom: 16 }}>
        <ShimmerBox width={160} height={16} borderRadius={6} />
      </View>

      {/* 5 Search Result Cards */}
      {[1, 2, 3, 4, 5].map((item) => (
        <View
          key={item}
          style={{
            flexDirection: 'row',
            backgroundColor: cardBg,
            borderColor,
            borderWidth: 1,
            borderRadius: 16,
            padding: 12,
            marginBottom: 12,
          }}
        >
          {/* Thumbnail Skeleton */}
          <ShimmerBox width={88} height={88} borderRadius={12} />

          {/* Details Skeleton */}
          <View style={{ flex: 1, marginLeft: 12, justifyContent: 'space-between' }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <ShimmerBox width={72} height={18} borderRadius={9} />
              <ShimmerBox width={45} height={14} borderRadius={4} />
            </View>

            <View style={{ gap: 6, marginVertical: 6 }}>
              <ShimmerBox width="90%" height={16} borderRadius={4} />
              <ShimmerBox width="65%" height={12} borderRadius={4} />
            </View>

            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <ShimmerBox width={70} height={20} borderRadius={6} />
              <ShimmerBox width={64} height={28} borderRadius={14} />
            </View>
          </View>
        </View>
      ))}
    </View>
  );
};
