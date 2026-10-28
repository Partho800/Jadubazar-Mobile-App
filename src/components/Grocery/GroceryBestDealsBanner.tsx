import React, { useState } from 'react';
import { View, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { resolveImageUrl } from '../../api/config';

interface GroceryBestDealsBannerProps {
  onPress?: () => void;
  banner?: any;
}

export const GroceryBestDealsBanner: React.FC<GroceryBestDealsBannerProps> = ({
  onPress,
  banner,
}) => {
  const { isDarkMode } = useTheme();
  const [imageError, setImageError] = useState(false);

  const resolvedUri = banner?.image ? resolveImageUrl(banner.image) : null;
  const isKnownBroken =
    !resolvedUri ||
    resolvedUri.includes('/grocery/best-deals-banner.jpg') ||
    resolvedUri.endsWith('/undefined') ||
    resolvedUri.endsWith('/null');

  if (isKnownBroken || imageError || !resolvedUri) {
    return null;
  }

  return (
    <View className="mx-2 sm:mx-4 my-5">
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={onPress}
        style={[
          styles.bannerContainer,
          { backgroundColor: isDarkMode ? '#1E293B' : '#F1F5F9' },
        ]}
        className="w-full overflow-hidden shadow-xs"
      >
        <Image
          source={{ uri: resolvedUri }}
          style={styles.bannerImage}
          resizeMode="cover"
          onError={() => setImageError(true)}
        />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  bannerContainer: {
    borderRadius: 15,
    overflow: 'hidden',
    width: '100%',
  },
  bannerImage: {
    width: '100%',
    height: 165,
    borderRadius: 15,
  },
});

export default GroceryBestDealsBanner;
